"""Shell checks of the herdr profile, run by agent_hook.py before each Bash command."""
import json
import os
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common  # noqa: E402
from shell import asks_help, options, parse  # noqa: E402

# herdr profile: removing a worktree deletes its ignored files, and evidence lives there.
CHECK = "Check `git -C PATH status --ignored`, move the evidence that notes cite to the main checkout, then remove the worktree with its literal path."
UNKNOWN = re.compile(r"[$`*?{}]")


def git(cwd, *args):
    try:
        return common.git(*args, cwd=cwd)
    except (subprocess.CalledProcessError, OSError):
        return ""


def expand(text, variables):
    """The text with the variables that the command or the environment sets."""
    return re.sub(r"\$(?:\{(\w+)\}|(\w+))", lambda m: variables.get(m.group(1) or m.group(2), m.group(0)), text)


def git_removes(c):
    """(folders of -C, worktree) of `git worktree remove`, or None. The worktree is "" when the command does not name it."""
    flags, rest = options(c.args, "Cc", ("git-dir", "work-tree", "namespace", "exec-path"), stop=True)
    if c.prog != "git" or rest[:1] != ["worktree"]:
        return None
    paths = options(rest[1:])[1]
    if paths[:1] != ["remove"]:
        return None
    return [v for f, v in flags if f == "-C"], paths[1] if len(paths) > 1 else ""


def herdr_removes(c):
    """(global flags, workspace id) of `herdr worktree remove`, or None."""
    flags, rest = options(c.args, "", ("session", "machine", "remote"), stop=True)
    if c.prog != "herdr" or rest[:2] != ["worktree", "remove"]:
        return None
    return flags, dict(options(rest[2:], "", ("workspace",))[0]).get("--workspace", "")


def herdr_path(flags, workspace):
    """The checkout of a workspace, as herdr itself lists it, or None."""
    names = {f for f, _ in flags}
    if not re.fullmatch(r"[\w:.-]+", workspace) or {"--machine", "--remote"} & names:
        return None
    args = ["herdr", *[a for f, v in flags if f == "--session" for a in (f, v)], "worktree", "list", "--workspace", workspace]
    try:
        out = subprocess.run(args, capture_output=True, text=True, timeout=10, check=True).stdout
        trees = json.loads(out)["result"]["worktrees"]
        return next((t["path"] for t in trees if t.get("open_workspace_id") == workspace), None)
    except (OSError, subprocess.SubprocessError, ValueError, KeyError, TypeError):
        return None


def worktree(cwd, name):
    """The folder that git takes a worktree name for: a path, or the last parts of a path in its list."""
    path = Path(os.path.join(cwd, os.path.expanduser(name)))
    if path.is_dir():
        return path
    listed = [line[9:] for line in git(cwd, "worktree", "list", "--porcelain").splitlines() if line.startswith("worktree ")]
    return next((Path(p) for p in listed if p.endswith("/" + name.strip("/"))), None)


def evidence(path, cfg):
    """Why the worktree cannot go yet, or None."""
    keep = list(cfg.get("keep_on_remove") or [])
    left = [e[3:] for e in git(path, "status", "--ignored", "--porcelain=v1", "-z").split("\0")
            if e.startswith("!! ") and common.matches(e[3:], keep)]
    if not left:
        return None
    shown = ", ".join(left[:5]) + (f" and {len(left) - 5} more" if len(left) > 5 else "")
    return (f"{path.name} still holds ignored evidence ({shown}). Move what notes cite to the main checkout, "
            "replacing the older copy there, check it, then remove the worktree; never archive the worktree.")


def problem(command, cfg, task):
    if "worktree" not in command:
        return None
    variables, folders = dict(os.environ), [((), str(common.CWD))]  # (subshell, its current folder)
    for c in parse(command):
        if c.remote or asks_help(c.args[2:]):
            continue
        here = next(f for scope, f in reversed(folders) if c.scope[:len(scope)] == scope)
        if not c.prog:
            variables.update({k: expand(v, variables) for k, v in c.assigns.items()})
        if c.prog in ("cd", "pushd"):
            target = expand((options(c.args)[1] or ["~"])[0], variables)
            folders.append((c.scope, os.path.join(here, os.path.expanduser(target))))
        found = git_removes(c)
        if found:
            name = expand(found[1], variables)
            for folder in found[0]:
                here = os.path.join(here, os.path.expanduser(expand(folder, variables)))
            if not name and c.via != "xargs":
                continue  # git itself refuses it
            if not name or UNKNOWN.search(here + name):
                return f"The check for ignored evidence cannot tell which worktree this removes. {CHECK}"
            path = worktree(here, name)
        else:
            found = herdr_removes(c)
            if not found:
                continue
            workspace = expand(found[1], variables)
            path = herdr_path(found[0], workspace)
            if not path:
                return (f"herdr names no local worktree for workspace '{workspace}', so the check for ignored evidence cannot run. "
                        f"Find the path with `herdr worktree list --workspace ID`. {CHECK}")
            path = Path(path)
        why = evidence(path, cfg) if path else None
        if why:
            return why
    return None
