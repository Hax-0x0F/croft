# 0010: Another person signs in on the sign-in screen

- Status: accepted
- Date: 2026-12-27

## Context

[ADR 0007](0007-nine-answers-about-lists-and-signing-in.md) puts signing in again into the box at the bottom.
[ADR 0008](0008-twelve-answers-about-columns-keys-and-words.md) added that a different person can sign in there too, and
that the box says before that the unsaved changes of the first one are lost. Built, that made a second form in the box,
two warnings, a way back and a rule for what the next person may see. The owner tried it on
[the page of round 14](../questions/round-14/index.html) and found it too much.

## Decision

- The box signs in only the person whose session has ended. For them the work comes back as it was, and the panel says
  nothing about it.
- "This is not me" leaves the box and leads to the ordinary sign-in screen. Whoever signs in there starts anew, at the
  start of the panel. No warning comes before.
- In the last minute before the end the row of the warning grows, and its button has the accent. Any other main button
  is gray for that time.
- While there is no connection, its row also stands in the box for signing in.

This replaces the point of ADR 0008 about a different person. The red row for the last minute and a message such as
"Signed in" were drawn too and not chosen.

## Consequences

- The box has one form, and no word about another person.
- A press of "This is not me" by mistake loses what was typed, without a question.
- An app needs a sign-in screen beside the box, and shows it when the person asks for it.
- How two people settle several fields that both changed is still open
  ([#34](https://github.com/Hax-0x0F/croft/issues/34)).
