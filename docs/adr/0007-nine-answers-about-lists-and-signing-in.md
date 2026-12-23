# 0007: Nine answers about lists, large things and signing in

- Status: accepted
- Date: 2026-12-23

## Context

Eight issues in the tracker needed a look before anyone could build them, for example lists with groups and creating in
steps. For some, [ADR 0005](0005-twelve-situations.md) had settled what happens, but not how it looks. The owner tried
two or three versions of each on [the page of round 11](../questions/round-11/index.html), in a window and on a phone.

## Decision

Lists:

- A list with groups stays one list. A group is a gray band that folds, and a folded band says how many problems are
  in it.
- A thing inside a thing is an indented row. The arrow opens it in place, and the name opens the details. There are at
  most two levels.
- When the server does not say how many rows there are, the number is "100+". Gray rows stand where the next part will
  come.
- "Select all" takes the rows that are loaded. The bar says "first 15 of 40" and has a link that selects all 40.

Large things:

- Creating in steps has the list of steps beside the form, with the answers given so far. On a phone the steps are a
  row of numbers above the form, and the form begins with the name of the current step. The last step sums up the answers.
- The place that the whole panel shows, such as one of several homes, is chosen in the menu: at the top of the sidebar,
  and as the first item of the bar on a phone. "All" is the first choice in its list.
- On a map the name of a link stands on a small plate. The number of problems is in the colored mark on the corner of a
  thing.

Signing in:

- A panel without a password has the same two parts as one with a password. The colored part is larger, and there is one
  button. On a phone the button is at the bottom.
- The end of a session, unsaved changes and a lost connection are rows of one box at the bottom. After the session has
  ended, the person signs in within that box. On a phone it comes up from the bottom.

## Consequences

- None of this is built when this record is written. The issues say what is.
- The box with rows replaces the separate boxes for saving and for a lost connection, so the rule about how they stack
  in the [HIG](../../HIG.md) changes when it is built.
- The steps take the window from one version and the phone from another. The owner has not seen the two together, so
  they look at it before it is merged.
- "Select all" does not take all. A person who misses the text in the bar changes only the loaded rows. That is safer
  than the reverse, where an action that cannot be undone also takes rows that nobody has seen.
- On a phone the choice of the place takes one of the five items of the bar, so one of the screens that stood there
  moves into "More".
- A number on a map does not say what it counts. The right column does.
- One case is still open: a session has ended, and a different person comes to the screen. Nobody has decided what the box
  offers them.
