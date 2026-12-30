# AGENTS.md

Instructions for every coding agent and person working in this repo. `CLAUDE.md` only imports this file.

## Project

**croft**: A design language for web panels: written rules, a React library and the checks that hold both.

- Guiding principle: the true state before a quick one, and the same way before a better way in one place.
- Read [HIG.md](HIG.md) before you build or change a screen, and [README.md](README.md) before you change the library.
- Start at [docs/roadmap.md](docs/roadmap.md). Decisions: [docs/adr/](docs/adr/). Findings: [docs/findings/](docs/findings/).
- Tracker: GitHub issues of `Hax-0x0F/croft` (`gh issue list`).
- Checks: `scripts/check.sh` (`--fast` for the quick steps). Narrow: `pnpm typecheck`, `pnpm lint`, `pnpm check`,
  `pnpm check:screens`.
- User-facing strings: PL and EN. The library's own words are in `src/texts.tsx`. The demos are in Polish.

## Layout

```text
src/        the library: tokens.css and croft.css, one file per area
demo/       demo apps: backups and catalog, vacuum, tasks (timed trials), soc
tests/      rules.tsx: code that must not compile, check-app.mjs: code that croft-check must report
scripts/    check.sh, contrast check, croft-check for apps, the screen test without a person
docs/       roadmap, ADRs, findings, research, picture questions
skill/      the skill for agents in an app that installs croft, packed with the library
.baseline/  managed checks (do not edit)
```

## Project rules

- Raw colours live in `src/tokens.css`. `src/theme.tsx` repeats four neutrals and holds the default accent, and
  `pnpm check` compares them. A new pair goes into `scripts/check-contrast.mjs`.
- A rule that the compiler can hold goes into types, with a case in `tests/rules.tsx`.
- A new component takes no `className` or `style` and gets an example in `demo/catalog.tsx`. A new screen or
  state goes into the list in `a11y.html`.
- A visual change is done when `scripts/check.sh` passes and you looked at the changed screens at 1200 and 390 px,
  light and dark. The full check runs `/a11y.html` in Chromium, and CI also in Firefox and WebKit
  ([README](README.md#the-screen-test)).
- Ask the owner about looks with pictures of one area in several versions, not with words ([ADR 0002](docs/adr/0002-the-look-is-chosen-with-pictures.md)).
- A change that gives an app work adds its line to `docs/changes.md`, in the same commit.
- All data in the demos is made up.
- herdr prefix: `croft-`

<!-- baseline:begin (managed: do not edit; see .baseline.json) -->
## Baseline rules

Shared rules from `.baseline.json`, checked by `.baseline/`. A project rule that differs goes in the project section above and links its ADR. A profile below may name its full rules in `.baseline/rules/`: read them before that work.

### Reading order

1. `handoff/HANDOFF.md`, if it exists and you are the coordinator. Task agents never read `handoff/`.
2. `docs/roadmap.md`, then the tracker (see Tracker).
3. Only the ADRs, findings and component READMEs the task needs.

Look a term up with `python3 -I .baseline/check_repo.py --term <word>`.

### Where knowledge lives

| Knowledge | Home |
|---|---|
| What comes next, and whether it is done | the tracker |
| Direction, current themes, non-goals | `docs/roadmap.md`, at most 40 lines, no task lists |
| A decision | `docs/adr/NNNN-title.md` with Status and Date. Supersede it, never delete it |
| What a component does, how to run it, its limits | the component's `README.md` |
| A finding about an area | `docs/findings/<area>.md`, or `<area>/<topic>.md` when one page is not enough: one heading per finding, with evidence and confidence |
| A procedure an agent repeats | a skill in `.claude/skills/` |

- A change updates its docs in the same commit. Delete a doc that stops being true. Git keeps the history.
- An ADR with status `proposed` is not a decision. Only the user accepts it.

### Writing

- Everything in the repo is in English. The project section names the languages of user-facing strings.
- Short sentences and plain words. No filler, hype, emoji or exclamation marks. State what was observed and where.
- An unchecked cause or limit is a hypothesis: say so, or check it first.
- No personal details or secrets in the repo.
- Prose in the repo goes through the `write-docs` skill.

### Glossary and sources

- `docs/glossary.md`, or the pages it links, names each idea once. Use its terms in docs, code and interface text. Add a new term there before you use it, on the page for its area if there are pages. A term marked undecided waits for the user, and so does removing an Avoid word.
- Facts about tools come from current vendor docs (Markdown or `llms.txt` first), tested on the version in use. Record page, date and version.

### Git

- Conventional Commits, imperative, at most 72 characters. The commit-msg hook checks them.
- No AI attribution in commits, pull requests or files: no co-author trailers, footers or session links. The hooks check it.
- Trunk-based: `main` is always green. Short branches `feat/…`, `fix/…`, `docs/…`. Squash or rebase, no merge commits.
- Commit only on your task's branch. The coordinator also commits docs and releases on `main`. Push, merge, tag or release only when the user asks.

### Checks

- `scripts/check.sh` runs every check, locally and in CI. Run narrow tests while you work, `--fast` before each commit and the full check before your last commit. For docs that no build or test reads, `--fast` is enough.
- Fix what a check finds. Do not turn a rule off. An exception carries its reason next to it.
- After three failed attempts to fix the same check, stop and report what you tried: the approach is probably wrong.
- Build warnings are bugs: fix them in the change that adds them. Never skip a flaky test, slow it with sleeps or retry it until it passes. Find the cause, or delete the test and say why in the commit body.

### Sessions and handoff

- Work whose output you need only as a summary goes to a subagent: `Explore` (haiku) for searches, logs and test output.

`handoff/` in the main checkout holds private notes between sessions. Git ignores it. `HANDOFF.md` holds state, agreements and next steps, `lab.md` local test data and hosts. Agreements with the user that outlive a task go in `agreements.md`. Older entries move to `log-YYYY-MM-DD.md`. Check live state before acting on a note. No secrets, even here.

### Parallel work

Each task runs in its own Git worktree, with its own agent and branch. Load the `repo-herdr` skill before you drive herdr, wait for an agent or merge its branch.

- **Coordinator:** the session in the main checkout. It plans with the user, writes briefs and reviews branches. It starts herdr agents, and merges, only when the user agrees. Subagents need no consent. It keeps the tracker and handoff current. It edits docs, handoff and ADR status, and makes release commits, rebases and merges. The only code it writes is a small, clear bug fix in a linked worktree. That is one problem, a known cause, a few lines and a test. The main checkout stays on `main`.
- **Task agent:** a session in a linked worktree, where `git rev-parse --git-dir` differs from `--git-common-dir`. It follows its brief, changes only the files the brief allows and commits on its branch. Its report ends with the HEAD hash on which `scripts/check.sh` passed. It never pushes, merges, starts herdr agents or edits the tracker. It can use subagents of its own.
- **Review by risk:** the coordinator reviews an ordinary change. A subagent that did not write it reviews a change to the project's core code, a migration, stored data, security or code of the coordinator.
- Worktree labels and agent names are `<prefix>-<task>`. Touch only this project's workspaces and agents.
- New work gets a new agent and brief, not a prompt to a finished session.
- Without herdr the roles stay the same: the user starts a separate session in a new `git worktree`.
- Real secrets (user vaults, keychain items, passwords, sudo) never enter panes. Test vaults and lab credentials may.

### Hosting: GitHub repository

- Git, CI and releases are on GitHub (`gh`). CI runs `scripts/check.sh` from `.github/workflows/`.
- The repo may become public: no private hosts, addresses, paths, names or emails. `.baseline/check_repo.py` checks this.

### Tracker: issues

- The tracker is this repo's issues: `tea issues ls` on Gitea, `gh issue list` on GitHub. One issue per deliverable, with a "done when", and sub-issues or dependencies for its parts and order. A milestone per phase and labels `status/*`, `prio/*`, `type/*`.
- Only the coordinator edits issues. A task agent gets the issue number and what it needs from the issue in its brief.
<!-- baseline:end -->
