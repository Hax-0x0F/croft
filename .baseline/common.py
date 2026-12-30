"""Shared helpers for the baseline checks. Standard library only."""
import hashlib
import json
import os
import re
import subprocess
from pathlib import Path


def git(*args, cwd=None):
    return subprocess.run(
        ["git", *args], cwd=cwd, capture_output=True, text=True, check=True
    ).stdout


def hooks_on(root):
    """core.hooksPath leads to the baseline's hooks: relative, or an absolute path to this or the main checkout."""
    try:
        value = git("config", "--type=path", "--get", "core.hooksPath", cwd=root).strip()
        main = Path(git("rev-parse", "--path-format=absolute", "--git-common-dir", cwd=root).strip()).parent
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False
    hooks = (Path(root) / value).resolve()
    return bool(value) and hooks in [(p / ".githooks").resolve() for p in (Path(root), main)]


def git_paths(folder=None):
    """(top folder, common Git dir) of the checkout that holds the folder, or (None, None)."""
    try:
        out = git("rev-parse", "--path-format=absolute", "--show-toplevel", "--git-common-dir", cwd=folder).splitlines()
        return Path(out[0]), Path(out[1])
    except (subprocess.CalledProcessError, OSError, IndexError):
        return None, None


def find_root():
    """The checkout to judge. An agent's shell can stand in another repo, so its hooks go by CLAUDE_PROJECT_DIR.

    That counts only when this file comes from there: a Git hook in another checkout judges its own. A linked
    worktree of the project is judged by its own files."""
    top, shared = git_paths()
    project = Path(os.environ.get("CLAUDE_PROJECT_DIR") or "/").resolve()
    if Path(__file__).resolve() == project / ".baseline" / "common.py":
        own, own_shared = git_paths(project)
        if not (top and shared == own_shared and (top / ".baseline.json").is_file()):
            return own or project
    return top or current_folder()


def current_folder():
    """The shell's folder, or the checkout of this file when that folder was deleted."""
    try:
        return Path.cwd()
    except FileNotFoundError:
        return Path(__file__).resolve().parents[1]


ROOT = find_root()
CWD = current_folder()  # where the agent's shell stands; agent_hook.py sets it from the call

# Size limits: [glob, max lines, max bytes]; 0 means no limit. First match wins.
DEFAULT_BUDGETS = [
    ["AGENTS.md", 200, 14336],
    ["CLAUDE.md", 20, 0],
    ["docs/roadmap.md", 40, 0],
    ["handoff/HANDOFF.md", 40, 4096],
    ["handoff/agreements.md", 100, 0],
    [".baseline/rules/**", 150, 0],
    ["**/SKILL.md", 500, 0],
    ["docs/findings/**", 300, 0],
    ["docs/adr/**", 200, 0],
    ["**/README.md", 250, 0],
    ["**/CHANGELOG.md", 0, 0],
    ["**", 400, 0],
]

CODE = ["**/*.swift", "**/*.m", "**/*.mm", "**/*.metal", "**/*.c", "**/*.cc", "**/*.cpp", "**/*.cxx", "**/*.h", "**/*.hpp",
        "**/*.rs", "**/*.kt", "**/*.java", "**/*.ts", "**/*.tsx", "**/*.js", "**/*.py", "**/*.go", "**/*.cs"]
# The first edit of a matching file in a session brings that profile's .baseline/rules/<module>.md to the agent.
RULES_PATHS = {
    "app": CODE + ["VERSION", "CHANGELOG.md", "scripts/release*", "**/Info.plist", "**/*.entitlements"],
    "apple": ["**/*.swift", "**/*.m", "**/*.mm", "**/*.metal", "**/*.xcstrings", "**/*.xcodeproj/**", "**/project.yml",
              "**/*.xcconfig", "**/*.entitlements", "**/Info.plist", "**/*.storyboard", "**/*.xib"],
    "android": ["**/*.kt", "**/*.java", "**/res/**", "**/*.gradle", "**/*.gradle.kts", "**/AndroidManifest.xml", "**/gradle/**", "**/libs.versions.toml"],
    "port": CODE + ["original/**", "docs/coverage.tsv", "scripts/*original*", "scripts/bundle-data*", "scripts/package*", "scripts/install*"],
    "re": ["tools/re/**", "docs/findings/**", "docs/symbols/**"],
    "knowledge": ["docs/**", "data/**", "tools/**"],
}

DEFAULTS = {
    "neutral": "private",  # team | private | public
    # Why the project wants less than its host asks for. apply.py reports a weaker level or a missing workflow without a reason.
    "host_exceptions": {"neutral": "", "workflow": ""},
    "budgets": [],  # project entries, checked before DEFAULT_BUDGETS
    "rules_paths": {},  # {module: [globs]}: replaces the entry of RULES_PATHS
    "docs_ignore": [],  # Markdown files the linter skips
    "originals_ok": [],  # tracked files that may equal a file unpacked from the originals
    "scan_ignore": [],  # files the repo scan skips
    "max_line": 0,  # 0: no line length limit
    "max_line_paths": ["docs/**"],  # where max_line applies
    "max_sentence_words": 50,
    "require_updated": None,  # {"include": [...], "exclude": [...]}
    "index": {},  # {"docs/README.md": {"include": [...], "exclude": [...]}}
    "unverified_links": False,
    "allow_polish": ["docs/glossary.md", "docs/glossary/**"],
    # Markdown that uses the product's terms; interface string files are always checked.
    # Research notes quote vendors and sources in their own words, so they are not checked.
    "glossary_paths": {"include": ["docs/**", "**/README.md"],
                       "exclude": ["docs/roadmap.md", "**/CHANGELOG.md", ".claude/**", ".pi/**", ".baseline/**",
                                   "docs/findings/**", "docs/sources.md", "docs/open-questions.md",
                                   "docs/dead-ends.md", "docs/experiments/**"]},
    "fluff_allow": [],
    "max_file_kb": 1024,
    "large_files": [],
    "ban_lesson_refs": True,
    # check_repo.py --skips: a regex of a skipped test in the log (a group is summed), the count locally and in CI
    "skips": {"pattern": "", "local": 0, "ci": 0, "why": ""},
    "context_warn_tokens": 150000,  # the prompt hook warns above this context size; 0 turns it off
    "task_context_warn_tokens": 300000,  # the same for a task agent in a linked worktree
    # Apple stack: .baseline/sim.py
    "bundle_id": "",  # the app's bundle identifier, for .baseline/feedback.py
    "simulators": 1,  # simulators that may run at once
    "simulator_device": "",  # device type name; empty: the newest iPhone Pro, or the newest Apple TV 4K with the tvos stack
    "screens_dir": "work/screens",  # in the main checkout
    "screenshot_max_px": 800,
    "simulator_stale_hours": 3,
    # android stack: .baseline/emu.py
    "emulators": 1,  # emulators that may run at once
    "emulator_image": "",  # sdkmanager name; empty: the newest one installed
    "emulator_device": "medium_phone",
    "emulator_gpu": "host",
    "emulator_stale_hours": 3,
    # ops profile: the pre-bash hook and check_repo.py
    "secret_paths": [],  # more globs of files that hold secret values; adds to SECRET_PATHS
    "secret_ok": [],  # globs that look like secrets but hold none; adds to SECRET_OK
    "ops_block": [],  # [{"pattern": regex, "reason": text}]: commands the hook refuses in every session
    "ops_write": [],  # regexes of commands that write to a live system; refused in task agents
    "ghidra": {},  # re profile: the Ghidra projects, see .baseline/analysis.py; empty: one, work/ghidra/programs
    "same_output": {"build": "", "run": "", "cases": []},  # port profile: .baseline/same_output.py
    "no_originals": "",  # port profile: the accepted ADR that says that the product uses no file of the original
    # device profile
    "device_role": "",  # research | software
    "spec_source": "",  # software role: the research repo, as apply.py --spec-from wrote it
    "research_private": ["research", "re", "jadx-out", "apk", "firmware", "captures", "dumps", "data", "work", ".local"],
    "device_write": [],  # more regexes of commands that write to the device: the project's flash scripts
    "device_stale_hours": 4,  # .baseline/device.py: an older lock may be taken over; one of another account is only reported
    "identifier_ok": [],  # files that may hold MAC addresses, with a reason in the project section
    "protected": {},  # {glob: the script that writes those files}: generated or byte-pinned, never edited by hand
    "append_only": [],  # knowledge profile: files whose lines are only ever added, such as a verified-claims log
    "keep_on_remove": [".local/**", "work/**", "data/**", "captures/**", "dumps/**"],  # herdr: evidence in a worktree
    # check_repo.py: ignored folders where sessions leave their output; keep: {glob: reason} for copies kept on purpose
    "artifacts": {"paths": ["artifacts", ".local", "work"], "max_gb": 20, "keep": {}},
    # tvOS stack: .baseline/atv.py
    "atv_cooldown_minutes": 10,  # after a run released with --heavy
    "atv_stale_hours": 2,
    "atv_screenshot_max_px": 1280,
}

MANAGED_DIRS = (".baseline/", ".githooks/", ".pi/extensions/baseline/")
LOCAL_HOOKS = (".githooks/pre-commit.local", ".githooks/commit-msg.local")  # the project's own steps after the baseline's


def in_managed_dir(rel):
    return rel.startswith(MANAGED_DIRS) and rel not in LOCAL_HOOKS


# Files that hold secret values in plain text, and look-alikes that hold none.
SECRET_PATHS = ["**/.env", "**/.env.*", "**/*.secret", "**/*.credentials", "**/*.dec", "**/*.dec.*",
                "**/secrets.yaml", "**/secrets.yml", "**/id_rsa", "**/id_ecdsa", "**/id_ed25519",
                "**/*.key", "**/*-key.pem", "**/*_key.pem", "**/*.key.pem"]
SECRET_OK = ["**/*.example", "**/*.sample", "**/*.template", "**/*.fake.*", "**/*.pub"]
# sops writes its metadata into every file it encrypts: YAML, JSON, dotenv and INI.
SOPS_MARK = re.compile(r'(?m)^sops:\s*$|"sops"\s*:\s*\{|^sops_[a-z_]+=|^\[sops\]')


def analysis_sets(cfg):
    return cfg.get("ghidra") or {"programs": {"project": "work/ghidra/programs", "export": "work/export"}}


class BadManifest(ValueError):
    """.baseline.json cannot be read."""


def read_manifest():
    """The content of .baseline.json, {} without the file. Raises BadManifest."""
    path = ROOT / ".baseline.json"
    if not exists(path):
        return {}
    try:
        manifest = json.loads(read_bytes(path).decode("utf-8"))
    except (OSError, ValueError) as e:
        raise BadManifest(f".baseline.json: not valid JSON ({e}). Fix that file first") from None
    for key in ("config", "modules", "managed"):
        if not isinstance(manifest, dict) or not isinstance(manifest.get(key, {}), dict):
            raise BadManifest(f".baseline.json: \"{key}\" must be an object. Fix that file first")
    return manifest


NESTED = ("host_exceptions", "skips", "same_output", "artifacts")  # config objects with fixed keys


def regex_problems(cfg):
    """The regexes in the config that do not compile."""
    found = [("skips.pattern", (cfg.get("skips") or {}).get("pattern") or "")]
    found += [(f"ops_block[{i}].pattern", r.get("pattern", "") if isinstance(r, dict) else None)
              for i, r in enumerate(cfg.get("ops_block") or [])]
    found += [(f"{key}[{i}]", p) for key in ("ops_write", "device_write") for i, p in enumerate(cfg.get(key) or [])]
    out = []
    for name, pattern in found:
        try:
            re.compile(pattern)
        except (re.error, TypeError) as e:
            out.append(f".baseline.json: config.{name} is not a regex ({e})")
    return out


def config_problems(manifest):
    """Keys that no check reads, values of the wrong kind, and regexes that do not compile."""
    config = manifest.get("config", {})
    kinds = {list: "a list", dict: "an object"}
    wrong = [f".baseline.json: config.{k} must be {kinds[type(DEFAULTS[k])]}" for k, v in config.items()
             if type(DEFAULTS.get(k)) in kinds and k != "glossary_paths" and v is not None and type(v) is not type(DEFAULTS[k])]
    if wrong:
        return wrong
    names = [k for k in config if k not in DEFAULTS]
    names += [f"{k}.{sub}" for k in NESTED if isinstance(config.get(k), dict) for sub in config[k] if sub not in DEFAULTS[k]]
    return [f".baseline.json: config.{name} is no setting of the baseline. Correct the name or remove it"
            for name in names] + regex_problems(config)


def load():
    """Return (manifest, config) from .baseline.json, with defaults filled in."""
    manifest = read_manifest()
    cfg = json.loads(json.dumps(DEFAULTS))
    cfg.update(manifest.get("config", {}))
    cfg["artifacts"] = {**DEFAULTS["artifacts"], **(cfg.get("artifacts") or {})}
    cfg["budgets"] = list(cfg.get("budgets") or []) + DEFAULT_BUDGETS
    # Defaults name baseline files (the glossary), so a project list adds to them instead of replacing them.
    cfg["allow_polish"] = list(dict.fromkeys(DEFAULTS["allow_polish"] + list(cfg.get("allow_polish") or [])))
    return manifest, cfg


def repo_files(tracked_only=False):
    """Files Git tracks, plus untracked files that are not ignored."""
    args = ["ls-files", "-z", "--cached"]
    if not tracked_only:
        args += ["--others", "--exclude-standard"]
    try:
        out = git(*args, cwd=ROOT)
    except subprocess.CalledProcessError:
        return []
    return sorted({p for p in out.split("\0") if p and (INDEX.get(str(ROOT / p)) or (ROOT / p).is_file())})


_GLOB_CACHE = {}


def glob_re(pattern):
    if pattern not in _GLOB_CACHE:
        out, i = "", 0
        while i < len(pattern):
            if pattern.startswith("**/", i):
                out, i = out + "(?:.*/)?", i + 3
            elif pattern.startswith("**", i):
                out, i = out + ".*", i + 2
            elif pattern[i] == "*":
                out, i = out + "[^/]*", i + 1
            elif pattern[i] == "?":
                out, i = out + "[^/]", i + 1
            else:
                out, i = out + re.escape(pattern[i]), i + 1
        _GLOB_CACHE[pattern] = re.compile(out + r"\Z")
    return _GLOB_CACHE[pattern]


def matches(path, patterns):
    return any(glob_re(p).match(path) for p in patterns or [])


def selected(path, rule):
    """rule is None, a list of globs, or {"include": [...], "exclude": [...]}."""
    if not rule:
        return False
    if isinstance(rule, list):
        return matches(path, rule)
    return matches(path, rule.get("include")) and not matches(path, rule.get("exclude"))


def sha256_bytes(data):
    return hashlib.sha256(data).hexdigest()


def same_as(data, digest):
    """The file has this hash, also when Git changed its line ends at the checkout (core.autocrlf)."""
    return digest in (sha256_bytes(data), sha256_bytes(data.replace(b"\r\n", b"\n")))


INDEX = {}  # {path: (blob, size) or None}: files whose staged content differs from the disk; None: not in the index


def use_index():
    """Judge what Git commits, not what is on the disk. Returns the staged files."""
    changed = [n for n in git("diff", "--name-only", "-z", cwd=ROOT).split("\0") if n]
    staged = git("diff", "--cached", "--name-only", "--no-renames", "-z", cwd=ROOT).split("\0")[:-1]
    entries = {}
    for line in git("ls-files", "-s", "-z", cwd=ROOT).split("\0"):
        head, _, name = line.partition("\t")
        if head.startswith("100"):  # a plain file, no link and no submodule
            entries[name] = head.split()[1]
    asked = [n for n in changed if n in entries]
    sizes = subprocess.run(["git", "cat-file", "--batch-check=%(objectsize)"], cwd=ROOT, capture_output=True, text=True,
                           check=True, input="".join(entries[n] + "\n" for n in asked)).stdout.split()
    INDEX.update({str(ROOT / n): None for n in staged if n not in entries and not (ROOT / n).is_symlink()})
    INDEX.update({str(ROOT / n): (entries[n], int(size)) for n, size in zip(asked, sizes)})
    return [n for n in staged if n in entries]


def exists(path):
    return INDEX[str(path)] is not None if str(path) in INDEX else Path(path).exists()


def file_size(path):
    return INDEX[str(path)][1] if INDEX.get(str(path)) else Path(path).stat().st_size


def read_bytes(path):
    """The content on the disk, or in the index after use_index(). Raises OSError."""
    if str(path) not in INDEX:
        return Path(path).read_bytes()
    if INDEX[str(path)] is None:
        raise FileNotFoundError(str(path))
    return blob(INDEX[str(path)][0])


BLOBS = []  # the one `git cat-file --batch` that serves every blob


def blob(sha):
    if not BLOBS:
        BLOBS.append(subprocess.Popen(["git", "cat-file", "--batch"], cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE))
    pipe = BLOBS[0]
    pipe.stdin.write(sha.encode() + b"\n")
    pipe.stdin.flush()
    size = int(pipe.stdout.readline().split()[2])
    return pipe.stdout.read(size + 1)[:size]


def sha256_file(path):
    if str(path) in INDEX:
        return sha256_bytes(read_bytes(path))
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def vendored(path):
    """True when a folder between the file and the repo root holds a VENDORED file."""
    for folder in Path(path).resolve().parents:
        if (folder / "VENDORED").exists():
            return True
        if folder == ROOT:
            return False
    return False


def read_text(path):
    """File text, or None for binary or undecodable files."""
    try:
        data = read_bytes(path)
    except OSError:
        return None
    if b"\0" in data[:8192]:
        return None
    try:
        return data.decode("utf-8")
    except UnicodeDecodeError:
        return None


BLOCK_BEGIN = "<!-- baseline:begin"
BLOCK_END = "<!-- baseline:end -->"


def agents_block(text):
    """The managed block of AGENTS.md, without its marker lines, or None."""
    start = text.find(BLOCK_BEGIN)
    end = text.find(BLOCK_END)
    if start < 0 or end < start:
        return None
    body_start = text.find("\n", start) + 1
    return text[body_start:end].strip("\n")


def is_secret_path(path, cfg):
    """A path (relative, absolute or remote) whose name says it holds secret values."""
    path = path.lstrip("/")
    if matches(path, SECRET_OK + list(cfg.get("secret_ok") or [])):
        return False
    return matches(path, SECRET_PATHS + list(cfg.get("secret_paths") or []))


def encrypted(path):
    """The file exists and sops encrypted it, so reading it shows no secret."""
    text = read_text(path)
    return bool(text and SOPS_MARK.search(text))


def denylist():
    """Private terms kept in the Git common dir, never committed."""
    try:
        common = Path(git("rev-parse", "--path-format=absolute", "--git-common-dir", cwd=ROOT).strip())
    except (subprocess.CalledProcessError, FileNotFoundError):
        return []
    path = common / "info" / "neutral-denylist"
    if not path.exists():
        return []
    terms = []
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            terms.append(line.lower())
    return terms
