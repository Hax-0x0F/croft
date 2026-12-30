#!/usr/bin/env python3
"""Remember which full steps of scripts/check.sh passed, so that the same files are not checked twice.

    check_cache.py dir          print the folder for the present files; it exists when they passed before
    check_cache.py save DIR NEW keep NEW, a folder with the output of each passed step, as DIR

The name of the folder is a hash of each file that Git tracks or would add, and of the tools of this machine. All
worktrees share the folders. Not seen: files that Git ignores, and services on the network. So a result ends after
DAYS, and `scripts/check.sh --force` runs each step again.
"""
import hashlib
import os
import platform
import shutil
import subprocess
import sys
import time
from pathlib import Path

DAYS = 7
TOOLS = ("bun", "cargo", "clang", "cmake", "ffmpeg", "gcc", "gitleaks", "go", "java", "jq", "magick", "node", "npm",
         "pnpm", "python3", "rustc", "shellcheck", "swift", "uv")


def git(root, *args):
    return subprocess.run(["git", *args], cwd=root, capture_output=True, check=True).stdout


def stamp(path):
    """Path, size and time of a file: an update changes at least one of them."""
    try:
        path = Path(path).resolve()
        info = path.stat()
        return f"{path} {info.st_size} {info.st_mtime_ns}"
    except OSError:
        return "none"


def machine():
    """What the result depends on outside the repo: the system and its tools."""
    yield platform.platform()
    for tool in TOOLS:
        found = shutil.which(tool)
        yield f"{tool} {stamp(found) if found else 'none'}"
    # swift and rustc on the PATH are only launchers.
    if shutil.which("xcode-select"):
        chosen = subprocess.run(["xcode-select", "-p"], capture_output=True, text=True).stdout.strip()
        yield f"xcode {os.environ.get('DEVELOPER_DIR', '')} {chosen} {stamp(Path(chosen).parent / 'version.plist')}"
    rust = Path(os.environ.get("RUSTUP_HOME") or Path.home() / ".rustup")
    for path in [rust / "settings.toml", *sorted((rust / "update-hashes").glob("*"))]:
        yield f"rust {stamp(path)}"


def content(path):
    """Kind and hash of a file, a link or a submodule."""
    if path.is_symlink():
        return "link " + os.readlink(path)
    if path.is_dir():
        if git(path, "status", "--porcelain"):
            raise ValueError(f"{path} has changes of its own")
        return "module " + git(path, "rev-parse", "HEAD").decode().strip()
    if not path.exists():
        return "deleted"
    digest = hashlib.sha256()
    with path.open("rb") as f:
        while block := f.read(1 << 20):
            digest.update(block)
    return f"{'run' if os.access(path, os.X_OK) else 'file'} {digest.hexdigest()}"


def folder():
    root = Path(os.fsdecode(git(None, "rev-parse", "--show-toplevel")).rstrip("\n"))
    shared = os.fsdecode(git(root, "rev-parse", "--path-format=absolute", "--git-common-dir")).rstrip("\n")
    key = hashlib.sha256()
    for line in machine():
        key.update(line.encode("utf-8", "surrogateescape") + b"\0")
    for name in sorted(set(git(root, "ls-files", "-z", "--cached", "--others", "--exclude-standard").split(b"\0")) - {b""}):
        key.update(name + b"\0" + content(root / os.fsdecode(name)).encode("utf-8", "surrogateescape") + b"\0")
    return Path(shared) / "baseline-check" / key.hexdigest()


def prune(parent):
    for old in parent.iterdir() if parent.is_dir() else ():
        if old.stat().st_mtime < time.time() - DAYS * 86400:
            shutil.rmtree(old, ignore_errors=True)


def save(target, new):
    if folder() != target:
        print("files changed during the check, so its result is not kept")
        return
    target.mkdir(parents=True, exist_ok=True)
    for path in Path(new).iterdir():
        part = target / f".{path.name}.{os.getpid()}"
        shutil.copyfile(path, part)
        part.replace(target / path.name)  # whole or not at all: another worktree can read it now


def main(args):
    try:
        if args == ["dir"]:
            found = folder()
            prune(found.parent)
            print(found)
        elif len(args) == 3 and args[0] == "save":
            save(Path(args[1]), args[2])
        else:
            print(__doc__, file=sys.stderr)
            return 2
    except (OSError, ValueError, subprocess.CalledProcessError) as e:
        print(f"check_cache.py: no result is kept: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
