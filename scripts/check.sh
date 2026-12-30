#!/bin/sh
# Every check that must pass before a task is finished. CI runs this file.
#   scripts/check.sh          every step
#   scripts/check.sh --fast   only the steps marked fast: before each commit
# Prints one line per step and the output of failed and skipped steps only; the full log is in $log.
# SCREENS names the browser of the screens and package steps: chromium (default), firefox or webkit.
# Pin tool versions here and nowhere else.
set -eu
cd "$(dirname "$0")/.."

fast=0
[ "${1:-}" = --fast ] && fast=1
log="$(git rev-parse --absolute-git-dir 2>/dev/null || echo /tmp)/check.log"
out="$log.step"
: > "$log"
failed=0
skipped=0
steps=0

# step NAME fast|full COMMAND...: run the command, keep its output in the log, show it only on failure.
# A command that exits with 77 could not run here: the step is reported as skipped, with its output.
step() {
    name=$1 when=$2
    shift 2
    [ "$when" = full ] && [ "$fast" = 1 ] && return 0
    steps=$((steps + 1))
    code=0
    "$@" > "$out" 2>&1 || code=$?
    if [ "$code" = 0 ]; then
        echo "ok    $name"
    elif [ "$code" = 77 ]; then
        echo "SKIP  $name"
        sed 's/^/      /' "$out"
        skipped=$((skipped + 1))
    else
        echo "FAIL  $name"
        sed 's/^/      /' "$out"
        failed=$((failed + 1))
    fi
    { printf '== %s\n' "$name"; cat "$out"; } >> "$log"
}

shell_scripts() {
    scripts=$(git ls-files --cached --others --exclude-standard -- '*.sh' .githooks |
        while IFS= read -r f; do if [ -f "$f" ]; then echo "$f"; fi; done)
    if [ -z "$scripts" ]; then
        echo "no shell scripts"
    elif command -v shellcheck >/dev/null 2>&1; then
        # shellcheck disable=SC2086
        shellcheck --severity=warning $scripts
    elif [ -n "${CI:-}" ]; then
        echo "shellcheck is required in CI"
        return 1
    else
        echo "shellcheck not installed; skipped locally"
    fi
}

step "Baseline: repo" fast python3 -I .baseline/check_repo.py
step "Baseline: docs" fast python3 -I .baseline/docs_lint.py
if [ -n "${CHECK_COMMITS:-}" ]; then
    step "Baseline: commits $CHECK_COMMITS" fast python3 -I .baseline/commit_lint.py --range "$CHECK_COMMITS"
fi
step "Shell" fast shell_scripts

step "Types" fast pnpm -s typecheck
step "Lint" fast pnpm -s lint
step "Contrast and apps" fast pnpm -s check
step "Build library" full pnpm -s build
step "Package in an app, ${SCREENS:-chromium}" full node scripts/check-package.mjs "${SCREENS:-chromium}"
step "Build demos" full pnpm -s build:demo
step "Screens in ${SCREENS:-chromium}" full node scripts/check-a11y.mjs "${SCREENS:-chromium}"

rm -f "$out"
mode=$([ "$fast" = 1 ] && echo "fast" || echo "full")
echo "check.sh ($mode): $steps steps, $failed failed, $skipped skipped. Log: $log"
[ "$failed" -eq 0 ]
