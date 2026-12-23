# 0006: Nine answers about forms, chosen from live samples

- Status: accepted
- Date: 2026-12-23

## Context

The fields for ordinary forms were built before the owner had seen them, and the question about rows that repeat was
still open from [round 9](0005-twelve-situations.md). The owner tried three versions of each on
[the page of round 10](../questions/round-10/index.html), with the built version among them where there was one.

## Decision

Four things stay as they were built:

- Fields that may stay empty say `(optional)` after their name. Required fields have no mark.
- The unit of a number stands inside its field.
- Several chosen values stand below their field, each with a remove button.
- A list has a search from 16 options.

Five things get a new look:

- Rows that repeat are text. A row opens its fields in place after "Change", and "Add" opens a new one at the end.
- An hour is chosen from a list of every half hour. Other minutes are typed.
- A range with hours names the day once, then "from" and "to". One press adds a second day.
- One of a few with explanations is a row of joined fields, with the sentence of the chosen one below.
- A long list on a phone opens as a sheet from the bottom, like the menu and the filters.

The owner also found the fields for a day and an hour too wide. They had a fixed width with empty room in it, so they
become as wide as what they hold.

## Consequences

- All five new looks were built on the day of this record. [Forms](../forms.md) has the rules.
- With joined fields a person sees only the sentence of the chosen option. Long names do not fit in the row, least of
  all on a phone, so those use a list with the sentence below.
- To add or change a row takes one press more than fields that are always open. The first look shows buttons.
- On a phone the search of a long list takes one press more, because the keyboard waits for it.
