#!/usr/bin/env python3
"""Coding agent hooks for the baseline: Claude Code (.claude/settings.json) and pi (.pi/extensions/baseline).

  agent_hook.py session-start [--agent claude|pi]   # one line per thing the user must set up
  agent_hook.py pre-edit [PATH]    # before an edit: refuse managed and protected files
  agent_hook.py post-edit [PATH]   # after an edit: managed files, AGENTS.md block, Markdown lint, glossary, briefs
  agent_hook.py post-bash          # after Bash: the same for files the command changed
  agent_hook.py prompt [--tokens N]  # before a prompt: warn when the context is large
  agent_hook.py pre-bash           # before Bash: the checks of the repo's profiles, hook_<module>.py
  agent_hook.py pre-read           # before Read, Grep and Glob: files a profile keeps from this session (ops)

After an edit without problems, post-edit and post-bash print the full rules of the profile that owns the file
(.baseline/rules/<module>.md), once per session. PATH is the edited file. Without it the hook reads the agent's JSON on stdin: Claude Code's
tool_input.file_path or pi's input.path. pre-bash and post-bash read {"tool_input": {"command": ...}} on stdin
from both agents. prompt reads Claude Code's transcript_path on stdin; pi passes its context size as --tokens.
Exit code 2 sends stderr back to the agent. A pre-* check that cannot run refuses too: the agents block a call
only on 2. The file .baseline.json stays open for repair with the edit tool.
"""
import importlib
import json
import os
import re
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))
# When the hook does not load, a merge conflict in its own files can be the cause. These whole commands stay open.
WAY_OUT = ("git status", "git diff", "git merge --abort", "git rebase --abort", "git cherry-pick --abort")
WAY_OUT_TEXT = "Only these exact commands still run: " + ", ".join(WAY_OUT) + "."


def way_out(argv, text):
    """The call is one of the commands that show or undo a failed merge, and nothing else."""
    try:
        return argv[:1] == ["pre-bash"] and json.loads(text)["tool_input"]["command"].strip() in WAY_OUT
    except (ValueError, KeyError, TypeError, AttributeError):
        return False


try:
    import common  # noqa: E402
    import docs_lint  # noqa: E402
except Exception as e:  # a broken file of the baseline: refuse before a call, say so after it
    before = sys.argv[1:2] and sys.argv[1].startswith("pre-")
    if way_out(sys.argv[1:], sys.stdin.read() if sys.argv[1:2] == ["pre-bash"] else ""):
        sys.exit(0)
    print(f"Baseline: the checks do not start ({type(e).__name__}: {e}). A merge conflict in .baseline/ can be the cause. "
          f"{WAY_OUT_TEXT if before else ''} Otherwise tell the user to re-apply the baseline (apply.py update --force).", file=sys.stderr)
    sys.exit(2 if before else 1)

ROOT = common.ROOT


def session_start(agent="claude"):
    data = read_input()
    if data.get("source") == "compact":  # the summary drops the rules this session was given
        forget_rules(session_key(data))
    if not common.hooks_on(ROOT):
        print("Baseline: Git hooks are off in this clone. Ask the user to run: git config core.hooksPath .githooks")
    missing = missing_requirements(agent)
    if missing:
        print("Baseline: required but not installed: " + "; ".join(missing) + ". Tell the user once.")
    if not is_task_agent():
        for line in update_hints() + handoff_problems():
            print(line)
    return 0


def handoff_problems():
    """HANDOFF.md over its size limit. Git ignores the file, so scripts/check.sh never sees it."""
    rel = "handoff/HANDOFF.md"
    text = common.read_text(ROOT / rel) if (ROOT / rel).is_file() else None
    if not text:
        return []
    return [f"{rel}: {msg}" for _, msg in docs_lint.size_problems(rel, text, common.load()[1])]


def session_key(data):
    """Names the reader of the rules: a session, or a subagent of it. Pi passes BASELINE_SESSION."""
    session = os.environ.get("BASELINE_SESSION") or data.get("session_id") or ""
    return f"{session}/{data['agent_id']}" if session and data.get("agent_id") else session


def rules_state():
    """(file, {session: [modules whose rules it was given]}) in this worktree's Git dir."""
    path = Path(common.git("rev-parse", "--absolute-git-dir", cwd=ROOT).strip()) / "baseline-rules-seen.json"
    try:
        return path, json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return path, {}


def forget_rules(session):
    try:
        path, seen = rules_state()
        if seen.pop(session, None) is not None:
            path.write_text(json.dumps(seen), encoding="utf-8")
    except (OSError, subprocess.CalledProcessError):
        pass


def give_rules(paths, data):
    """Print the full rules of each profile that owns one of the edited paths, once per session."""
    session = session_key(data)
    if not session or not paths:
        return
    manifest, cfg = common.load()
    globs = {**common.RULES_PATHS, **(cfg.get("rules_paths") or {})}
    try:
        state, seen = rules_state()
        had = seen.get(session, [])
        new = [m for m in manifest.get("modules", {}) if m in globs and m not in had
               and (HERE / "rules" / f"{m}.md").is_file() and any(common.matches(p, globs[m]) for p in paths)]
        if not new:
            return
        seen.pop(session, None)
        seen[session] = had + new
        state.write_text(json.dumps(dict(list(seen.items())[-50:])), encoding="utf-8")
    except (OSError, subprocess.CalledProcessError):
        return
    text = "\n\n".join((HERE / "rules" / f"{m}.md").read_text(encoding="utf-8").strip() for m in new)
    print(json.dumps({"hookSpecificOutput": {
        "hookEventName": "PostToolUse",
        "additionalContext": "Baseline: these rules apply to the file you changed. Check your change against them.\n\n" + text}}))


WATCHED = ("modules", "managed", "template", "tools")  # what reaches a repo; tests and docs of the baseline do not
STALE_FETCH_DAYS = 7


def baseline_clone():
    """A local clone of the baseline: $BASELINES_DIR, or a `baselines` repo next to this one in the workspace."""
    if os.environ.get("BASELINES_DIR"):
        found = [Path(os.path.expanduser(os.environ["BASELINES_DIR"]))]
    else:
        try:
            main = Path(common.git("rev-parse", "--path-format=absolute", "--git-common-dir", cwd=ROOT).strip()).parent
        except (subprocess.CalledProcessError, FileNotFoundError):
            return None
        found = sorted(main.parent.parent.glob("*/baselines"))
    return next((p for p in found if (p / "tools" / "apply.py").is_file() and (p / ".git").exists()), None)


def update_hints():
    """Lines for the coordinator when the baseline moved on since this repo's last update. Local Git only."""
    manifest, _ = common.load()
    release = (manifest.get("release") or "").removesuffix("-dirty")
    clone = baseline_clone()
    if not clone or not release or release == "unreleased":
        return []
    shown = "~/" + clone.relative_to(Path.home()).as_posix() if clone.is_relative_to(Path.home()) else str(clone)
    out = []
    try:
        base = common.git("rev-parse", "--verify", "-q", release + "^{commit}", cwd=clone).strip()
        newer = int(common.git("rev-list", "--count", f"{base}..HEAD", "--", *WATCHED, cwd=clone).strip() or 0)
    except (subprocess.CalledProcessError, ValueError):
        base, newer = None, 0
    if base is None:
        out.append(f"Baseline: this repo was updated from a baseline commit the clone at {shown} does not have. "
                   f"Tell the user once: `git -C {shown} pull`.")
    elif newer:
        out.append(f"Baseline: {newer} newer baseline commit(s) since this repo's last update. Tell the user once; "
                   f"the update is `python3 {shown}/tools/apply.py update .`, then review the diff and commit it as "
                   "chore(baseline): ...")
    fetched = clone / ".git" / "FETCH_HEAD"
    if fetched.exists():
        days = int((time.time() - fetched.stat().st_mtime) // 86400)
        if days > STALE_FETCH_DAYS:
            out.append(f"Baseline: the clone at {shown} was last fetched {days} days ago; it may be behind. "
                       f"Tell the user once: `git -C {shown} pull`.")
    return out


def skill_places(agent, skill):
    home = Path.home()
    places = [ROOT / ".claude" / "skills" / skill, ROOT / ".agents" / "skills" / skill,
              home / ".agents" / "skills" / skill]
    if agent == "pi":
        places.append(home / ".pi" / "agent" / "skills" / skill)
    else:
        places.append(home / ".claude" / "skills" / skill)
        places += list((home / ".claude" / "plugins" / "cache").glob(f"*/*/*/skills/{skill}"))
    return places


def missing_requirements(agent="claude"):
    manifest, _ = common.load()
    needs = manifest.get("requires", {})
    out = []
    for skill, source in needs.get("skills", {}).items():
        if not any((p / "SKILL.md").exists() for p in skill_places(agent, skill)):
            out.append(f"skill {skill} (from {source})")
    if agent != "claude":
        return out
    try:
        path = Path.home() / ".claude" / "plugins" / "installed_plugins.json"
        installed = json.loads(path.read_text()).get("plugins", {})
    except (OSError, ValueError):
        installed = {}
    for plugin in needs.get("plugins", []):
        if plugin not in installed:
            out.append(f"plugin {plugin} (/plugin install {plugin})")
    return out


def read_input():
    if sys.stdin is None or sys.stdin.isatty():
        return {}
    global CALL
    text = CALL = sys.stdin.read()
    try:
        data = json.loads(text) if text.strip() else {}
        folder = data.get("cwd") or ""
        if os.path.isabs(folder) and os.path.isdir(folder):
            common.CWD = Path(folder)
        return data
    except (ValueError, AttributeError):
        if STRICT:
            raise ValueError("the call on stdin is not a JSON object") from None
        return {}


STRICT = False  # a pre-* check: input that cannot be read is refused
CALL = ""  # what came on stdin


def is_managed(rel):
    """The baseline wrote the file: a folder of its own, or a skill or agent that the manifest lists."""
    return common.in_managed_dir(rel) or rel in common.read_manifest().get("managed", {})


def refuse(text):
    """Send the reason to the agent. Exit code 2 blocks the call, or marks its result as an error."""
    print(text if text.startswith("Baseline") else f"Baseline: {text}", file=sys.stderr)
    return 2


def protected_problem(rel, command=None):
    """config.protected maps a glob to the script that writes those files: generated or byte-pinned files."""
    _, cfg = common.load()
    for glob, writer in (cfg.get("protected") or {}).items():
        if common.matches(rel, [glob]):
            if command and writer and (writer in command or Path(writer).name in command):
                return None
            return f"{rel} is written by `{writer}`, never by hand. Revert this edit and run that instead."
    return None


def ignored(rel):
    """Git ignores the file: a report in a build folder or a private note, not a doc of the repo."""
    return subprocess.run(["git", "check-ignore", "-q", "--", rel], cwd=ROOT, capture_output=True).returncode == 0


def problems_for(rel, path, command=None):
    """Problems with one changed file, for the agent that changed it."""
    if rel == ".baseline.json":
        return manifest_edit(path)
    why = protected_problem(rel, command)
    if why:
        return [why]
    if is_managed(rel):
        return [f"{rel} is managed by the baseline. Revert this edit; project rules go in AGENTS.md above the baseline block."]
    problems = []
    if rel == "AGENTS.md":
        run = subprocess.run([sys.executable, "-I", str(HERE / "check_repo.py"), "--managed"],
                             capture_output=True, text=True, cwd=ROOT)
        problems += [l for l in run.stdout.splitlines() if l.startswith("AGENTS.md")]
    if rel.endswith(".md") and path.exists() and not ignored(rel):
        run = subprocess.run([sys.executable, "-I", str(HERE / "docs_lint.py"), str(path)],
                             capture_output=True, text=True, cwd=ROOT)
        problems += run.stdout.splitlines()
    if rel == "handoff/HANDOFF.md":
        problems += handoff_problems()
    problems += avoid_removed(rel, path) + brief_model(rel, path)
    return problems


def manifest_edit(path):
    """The project owns the "config" section of .baseline.json; the rest is written by apply.py."""
    try:
        now = common.read_manifest()
    except common.BadManifest as e:
        return [str(e)]
    if problems := common.config_problems(now):
        return problems
    try:
        before = json.loads(common.git("show", "HEAD:.baseline.json", cwd=ROOT))
    except (subprocess.CalledProcessError, ValueError):
        return []
    changed = sorted(k for k in set(now) | set(before) if k != "config" and now.get(k) != before.get(k))
    if changed:
        return [f".baseline.json: {', '.join(changed)} changed. Only \"config\" is the project's; revert the rest."]
    return []


def avoid_words(text):
    import check_repo
    words, term, fence = set(), None, False
    for line in (text or "").splitlines():
        if line.lstrip().startswith(("```", "~~~")):
            fence = not fence
        if fence:
            continue
        m = check_repo.TERM.match(line)
        if m:
            term = m.group(1)
            continue
        m = check_repo.AVOID.match(line)
        if m and term:
            words |= {f"'{w.strip().strip('`').lower()}' ({term}, {check_repo.lang_tag(m.group(1))})"
                      for w in m.group(2).split(",") if w.strip()}
    return words


def avoid_removed(rel, path):
    """Removing an Avoid word to pass the glossary check is the user's decision, not the agent's."""
    import check_repo
    if not check_repo.is_glossary(rel):
        return []
    try:
        before = common.git("show", f"HEAD:{rel}", cwd=ROOT)
    except subprocess.CalledProcessError:
        return []
    gone = sorted(avoid_words(before) - avoid_words(common.read_text(path) if path.exists() else ""))
    if not gone:
        return []
    return [f"{rel}: Avoid words removed: {', '.join(gone)}. Only the user changes the glossary. "
            "Unless the user agreed in this conversation, restore them and fix the text instead."]


MODEL = re.compile(r"\bModel:\s*(\S+)(.*)")


def brief_model(rel, path):
    """A brief names its model, and opus carries its reason."""
    if not common.matches(rel, ["handoff/briefs/*.md"]) or not path.exists():
        return []
    m = MODEL.search(common.read_text(path) or "")
    if not m:
        return [f"{rel}: no 'Model:' line. Default sonnet; opus needs a reason, as 'Model: opus (reason)'."]
    if "opus" in m.group(1).lower() and not re.match(r"\s*\(\S", m.group(2)):
        return [f"{rel}: 'Model: opus' without a reason. Write 'Model: opus (reason)' or use sonnet."]
    return []


def edited_path(args, data=None):
    if args:
        return args[0]
    data = read_input() if data is None else data
    return (data.get("tool_input") or {}).get("file_path") or (data.get("input") or {}).get("path") or ""


def relative(file_path):
    """The path relative to the repo root, or None when it is outside the repo."""
    if not file_path:
        return None
    path = (common.CWD / Path(file_path).expanduser()).resolve()
    if not path.is_relative_to(ROOT):
        return None
    return path.relative_to(ROOT).as_posix()


def pre_edit(args):
    """Refuse an edit before it happens. .baseline.json is checked after the edit: its "config" is the project's,
    and a fault in it must not block its own repair."""
    rel = relative(edited_path(args))
    if rel is None or rel == ".baseline.json":
        return 0
    if is_managed(rel):
        problem = f"{rel} is managed by the baseline. Do not edit it; project rules go in AGENTS.md above the baseline block."
    else:
        problem = protected_problem(rel)
    if problem:
        return refuse(problem.replace("Revert this edit and run", "Do not edit it; run"))
    return 0


def post_edit(args):
    data = {} if args else read_input()
    rel = relative(edited_path(args, data))
    if rel is None:
        return 0
    problems = problems_for(rel, ROOT / rel)
    if problems:
        return refuse("\n".join(problems))
    give_rules([rel], data)
    return 0


def changed_files():
    """Paths that differ from HEAD or are untracked and not ignored."""
    out = common.git("status", "--porcelain", "-z", "--untracked-files=all", cwd=ROOT)
    entries, paths = out.split("\0"), []
    i = 0
    while i < len(entries):
        e = entries[i]
        i += 1
        if len(e) > 3:
            paths.append(e[3:])
            if e[0] in "RC":
                i += 1  # the old name of a rename follows
    return paths


def post_bash():
    """Files changed through the shell (sed, heredocs, scripts) get the same checks as Edit and Write."""
    data = read_input()
    command = (data.get("tool_input") or {}).get("command") or ""
    try:
        stamp = Path(common.git("rev-parse", "--absolute-git-dir", cwd=ROOT).strip()) / "baseline-hook-stamp"
        paths = changed_files()
    except (subprocess.CalledProcessError, FileNotFoundError):
        return 0
    last = stamp.stat().st_mtime_ns if stamp.exists() else None
    stamp.touch()
    if last is None:
        return 0
    problems, changed = [], []
    for rel in paths:
        path = ROOT / rel
        try:
            if path.is_file() and path.stat().st_mtime_ns > last:
                if "apply.py" in command and (rel == ".baseline.json" or is_managed(rel)):
                    continue  # the maintainer re-applying the baseline
                problems += problems_for(rel, path, command)
                changed.append(rel)
        except OSError:
            continue
    if problems:
        return refuse("\n".join(problems))
    give_rules(changed, data)
    return 0


def context_tokens(transcript):
    """Context size of the last assistant turn, from the usage the transcript records."""
    try:
        with open(transcript, "rb") as f:
            f.seek(0, 2)
            f.seek(max(0, f.tell() - (2 << 20)))
            lines = f.read().decode("utf-8", "replace").splitlines()
    except OSError:
        return 0
    for line in reversed(lines):
        if '"usage"' not in line:
            continue
        try:
            usage = (json.loads(line).get("message") or {}).get("usage") or {}
        except ValueError:
            continue
        if usage:
            # A turn with several model calls (an advisor, for example) records their sum. The last call to
            # the main model has the size of the context.
            calls = [i for i in usage.get("iterations") or [] if isinstance(i, dict) and i.get("type") == "message"]
            usage = calls[-1] if calls else usage
            return sum(usage.get(k) or 0 for k in
                       ("input_tokens", "cache_read_input_tokens", "cache_creation_input_tokens"))
    return 0


def is_task_agent():
    """A task agent works in a linked worktree, where the Git dir differs from the common dir."""
    try:
        dirs = common.git("rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir",
                          cwd=ROOT).split("\n")
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False
    return len(dirs) >= 2 and dirs[0] != dirs[1]


def prompt(tokens=None):
    """Every turn re-reads the whole context, so a long session costs more with each prompt.

    tokens is the context size when the agent knows it (pi); otherwise it comes from Claude Code's transcript."""
    data = read_input() if tokens is None else {}
    _, cfg = common.load()
    task = is_task_agent()
    limit = cfg.get("task_context_warn_tokens" if task else "context_warn_tokens") or 0
    if tokens is None:
        tokens = context_tokens(data.get("transcript_path") or "") if limit else 0
    if not limit or tokens < limit:
        return 0
    k = tokens // 1000
    if task:
        advice = (
            "Finish the part of the brief you are on and commit it; never stop for context size before "
            "your first commit. Then, if much of the brief is left, write the report of what is done and "
            "what is left, and stop: the coordinator starts a fresh agent. A brief update from the "
            "coordinator is part of this task, not new work.")
    else:
        advice = (
            "At the next natural break, save the state in handoff/HANDOFF.md and suggest that the user "
            "start a fresh session with /clear. New work goes to a new session or agent, not to this one.")
    print(json.dumps({
        "systemMessage": f"Context: {k}K tokens. Each prompt re-reads all of it; consider a fresh session.",
        "hookSpecificOutput": {
            "hookEventName": "UserPromptSubmit",
            "additionalContext": (
                f"Baseline: this session's context is {k}K tokens (warning at {limit // 1000}K). {advice}"),
        },
    }))
    return 0


HOOK_MODULES = ("apple", "ops", "device", "herdr", "android")


def profile_hook(module):
    """The profile's own checks, hook_<module>.py next to this file, or None."""
    return importlib.import_module(f"hook_{module}") if (HERE / f"hook_{module}.py").is_file() else None


def bash_problem(command, manifest, cfg):
    """The first reason any enabled profile refuses a shell command, with its profile, or None."""
    task = is_task_agent()
    for module in HOOK_MODULES:
        hook = profile_hook(module) if module in manifest.get("modules", {}) else None
        why = hook.problem(command, cfg, task) if hook else None
        if why:
            return module, why
    return None


def pre_bash():
    """Before Bash: the checks of the repo's profiles, in one process."""
    data = read_input()  # first: a check that fails later still knows the command
    manifest, cfg = common.load()
    if broken := common.regex_problems({k: v for k, v in cfg.items() if k != "skips"}):
        raise common.BadManifest(broken[0])
    found = bash_problem((data.get("tool_input") or {}).get("command") or "", manifest, cfg)
    return refuse(f"Baseline ({found[0]}): {found[1]} If only the user can do it, ask them.") if found else 0


def pre_read():
    """Before Read, Grep and Glob: files that a profile keeps from this session, and files that hold secret values."""
    call = read_input()
    data = call.get("tool_input") or {}
    base = data.get("file_path") or data.get("path") or ""
    if data.get("file_path") and relative(base) == ".baseline.json":
        return 0  # an agent reads the file before it repairs it
    manifest, cfg = common.load()
    tool = call.get("tool_name") or "Read"
    # A Glob pattern and the glob of Grep name files too. The pattern of Grep is text to find.
    globs = [data.get("glob"), data.get("pattern") if tool == "Glob" else None]
    paths = [p for p in [base, *(os.path.join(base, g) for g in globs if g)] if p]
    for module in HOOK_MODULES:
        hook = profile_hook(module) if paths and module in manifest.get("modules", {}) else None
        guards = hasattr(hook, "read_problem") and tool in getattr(hook, "READ_TOOLS", (tool,))
        checks = (hook.read_problem(p, cfg, is_task_agent()) for p in paths) if guards else ()
        why = next((w for w in checks if w), None)
        if why:
            return refuse(f"Baseline ({module}): {why}")
    return 0


def main(argv):
    if argv[:1] == ["session-start"]:
        return session_start(argv[2] if argv[1:2] == ["--agent"] and len(argv) > 2 else "claude")
    if argv[:1] == ["pre-edit"]:
        return pre_edit(argv[1:])
    if argv[:1] == ["post-edit"]:
        return post_edit(argv[1:])
    if argv == ["post-bash"]:
        return post_bash()
    if argv == ["prompt"]:
        return prompt()
    if argv[:2] == ["prompt", "--tokens"] and len(argv) == 3 and re.fullmatch(r"[0-9]+", argv[2]):
        return prompt(int(argv[2]))
    if argv == ["pre-read"]:
        return pre_read()
    if argv in (["pre-bash"], ["pre-tool"], ["pre-gui"]):  # the last two: settings written before 2026-12
        return pre_bash()
    print(__doc__.strip(), file=sys.stderr)
    return 0


def guarded(argv):
    """Run a check. One that fails with an error refuses the call when it stands before it."""
    global STRICT
    STRICT = argv[:1] != [] and argv[0].startswith("pre-")
    try:
        return main(argv)
    except Exception as e:
        if not STRICT and not isinstance(e, common.BadManifest):
            raise
        if argv[:1] in (["prompt"], ["session-start"]):  # exit code 2 would drop the user's prompt
            print(f"Baseline: {e}. Until then the hooks refuse Bash and edits. Repair it with the edit tool.")
            return 0
        what = str(e) if isinstance(e, common.BadManifest) else f"the {argv[0]} check failed ({type(e).__name__}: {e})"
        if way_out(argv, CALL):
            return 0
        return refuse(f"{what}. Until then the baseline refuses this call. The edit tool may repair .baseline.json. {WAY_OUT_TEXT}"
                      if STRICT else what)


if __name__ == "__main__":
    sys.exit(guarded(sys.argv[1:]))
