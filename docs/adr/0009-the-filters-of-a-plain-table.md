# 0009: The filters of a plain table stand above its box

- Status: accepted
- Date: 2026-12-24

## Context

A `Workbench` has a row for the search and the filters, and an ordinary page has none. An agent that built a panel from
the package alone put them into a group of their own, and on a phone the list then began in the middle of the screen
([#73](https://github.com/Hax-0x0F/croft/issues/73)). The owner tried that and two other places on
[the page of round 13](../questions/round-13/index.html).

## Decision

The search and the filters of a `DataTable` stand in one row above the box of the table, as in a `Workbench`. On a
phone the search stays in the row, and the filters and the order go into the sheet.

A row inside of the box, above the columns, was drawn too and not chosen.

## Consequences

- It is built since 2026-12-25, in `src/tools.tsx`, and `Workbench` uses the same row.
- The same filters stand in the same place in every list, so a person learns them once.
- On a page with several groups the row belongs a little less clearly to its table.
- On a phone the order of a table with filters moves from above the table into the sheet.
