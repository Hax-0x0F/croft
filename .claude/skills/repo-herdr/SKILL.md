---
name: repo-herdr
description: Use when coordinating task work in this repo, one worktree and one agent per task. Also use when working as a task agent in a linked worktree. Covers roles, consent, briefs, reports, review and the fallback without herdr. Not for herdr outside this repo or for ordinary terminal work.
---

# Task work with herdr

The rules are in `AGENTS.md`, section Parallel work. This skill says how to apply them.

## First check

1. `test "${HERDR_ENV:-}" = 1`. If it fails, this session is not inside herdr: see [Without herdr](#without-herdr).
2. Read all of `herdr --skill` once per session. Run a command group without a subcommand (`herdr worktree`, `herdr agent`) to see its syntax. Never run bare `herdr`.
3. Your role: `git rev-parse --git-dir` equals `git rev-parse --git-common-dir` in the main checkout (coordinator) and differs in a linked worktree (task agent).

## Read the page for your role

- Coordinator: [coordinator.md](coordinator.md), all of it before the first brief, agent start, wait or merge.
- Coordinator whose user lets work go on without them: also [unattended.md](unattended.md).
- Task agent: [task-agent.md](task-agent.md). Do not read the other pages.

## Without herdr

When `HERDR_ENV` is not `1`, keep the same roles and limits. Tell the user that herdr is not available and
propose each task with its brief. With the user's agreement, they start a separate session in a new
worktree, for example after `git worktree add -b feat/example ../<repo>-example main`. That session follows
the task agent rules. The only code the coordinator writes is still a small bug fix.
