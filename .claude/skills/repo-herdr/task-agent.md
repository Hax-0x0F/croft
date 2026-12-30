# Task agent

- Work only on your brief, in your worktree, and commit only on your branch. Commit at each working milestone, so work survives an interruption.
- If something outside your brief needs a change, report it instead of making it.
- Never push, merge, start herdr agents, edit the tracker or read `handoff/`. Subagents of your own, such as `Explore` or
  `sim-driver`, are allowed.
- Temporary files, commit messages included, go in a directory from `mktemp -d` or your tool's own scratchpad,
  never a fixed path that another agent may also use.
- Data that exists only in the main checkout (`original/`, `work/`) is reached through the paths your brief or the project's scripts give.
- Run narrow tests while working, `scripts/check.sh --fast` before each commit and the full check once before
  your last commit, again only after a fix. Run it in your tool's background mode. Write
  the final report only after its result arrives.
- Split commits by feature, so each one builds and passes its tests.
- End the report as the brief says, with the HEAD hash on which `scripts/check.sh` passed.
