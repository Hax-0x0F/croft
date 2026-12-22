# 0004: Croft is under the MIT licence

- Status: accepted
- Date: 2026-12-22

## Context

The owner wants others to be able to use Croft later, and does not care about being named. The built library contains
code of ten packages. Nine are under MIT and one is under ISC, and both licences ask that their text goes with each copy.

## Decision

- Croft, its rules and its docs are under MIT. The copyright line names the GitHub account `Hax-0x0F`.
- `THIRD-PARTY-LICENSES.txt` goes out with the library. `pnpm notices` writes it. `pnpm check` fails when it is out
  of date, or when a package comes with a licence that is not on the list in `scripts/third-party.mjs`.
- The repo becomes public after a review of its files and history. The owner approves the switch itself.

## Consequences

- Anyone may build a closed product on Croft and give nothing back. MPL-2.0 would have asked for changed files, but
  some companies avoid it.
- An app that bundles Croft has to keep both licence files or their text.
- Since 2026-12-22 the built library contains no code of other packages (7ed3a1d). An app installs them itself, so it
  takes their licences from its own installation. `THIRD-PARTY-LICENSES.txt` says that nothing is included.
- Skills in `.claude/skills/` from other authors keep their own MIT licences.
