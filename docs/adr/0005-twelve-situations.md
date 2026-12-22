# 0005: Twelve situations, chosen from live samples

- Status: accepted
- Date: 2026-12-22

## Context

Panels meet the same situations: old data, a session that ends, a file that is refused. The HIG had no answer for these
twelve, so each app would invent one. The owner tried two to four versions of each on
[the page of round 9](../questions/round-9/index.html), in the way that
[ADR 0002](0002-the-look-is-chosen-with-pictures.md) describes.

## Decision

- The time of the data and "Refresh" always stand under the title. Old data gets a mark and a sentence.
- A new thing with up to six fields opens in the right column, more on a page of its own. No dialog.
- A time that repeats is a choice of ready plans and "Other…" with the fields. The next run is always shown.
- A file is dropped on a marked place or chosen there. The export of a list is a menu that asks what to take.
- A text that does not fit is cut at the end, and a tip and the details have the whole of it. Names that differ only
  at the end then look the same.
- When somebody else changed the same field, a dialog shows both values.
- When a session ends, signing in happens over the page. No sentence promises that the form stays.
- When some of the selected rows fail, a dialog lists them with the reasons.
- A copy button always stands beside the value. A key is hidden at first.
- A test that worked has a green mark and a sentence in its group.
- A page without access stays in the menu and says whom to ask. The project gives all its words.

## Consequences

- None of this is built when this record is written. The issues say what is.
- For rows that repeat in a form the owner took none of the versions. Rows of fields looked crowded, and a table edited
in place and a list that opens its rows did not look as if one could type there. That question is asked again.
