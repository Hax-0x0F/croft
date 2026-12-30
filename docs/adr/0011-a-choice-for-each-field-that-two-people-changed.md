# 0011: A choice for each field that two people changed

- Status: accepted
- Date: 2026-12-30

## Context

[ADR 0005](0005-twelve-situations.md) says that a dialog shows both values when somebody else changed the same field.
The sample of it had one field. Two people can also change several fields of one thing, and
[ADR 0010](0010-another-person-signs-in-on-the-sign-in-screen.md) left open how they settle those.

The owner saw three live versions on [the page of round 14](../questions/round-14/index.html): a choice for each field
with none made, one choice for all fields, and a choice for each field with the person's own value chosen at first. The
owner did not choose a version there. On 2026-12-30 they agreed to the proposal to build the first of the three.

## Decision

- One dialog holds all the fields that both people changed. Each has its own choice between the two values.
- Nothing is chosen at first. "Save" with a choice missing says so at that field and does not send.
- With a single field the dialog stays as ADR 0005 has it: both values, and a button for each.

One choice for all fields lost, because the person may want their own date and the other person's note. A choice made
at first lost, because with the person's own values chosen, pressing "Save" at once would overwrite the other person's work unread.

## Consequences

- The person makes one choice for every such field, and then presses "Save". We expect this to be rare, and have not measured it.
- The one-field dialog and the one for several fields look different.
