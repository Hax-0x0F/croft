# 0008: Twelve answers about columns, keys, comments and words

- Status: accepted
- Date: 2026-12-24

## Context

Seven issues in the tracker had no look or no rule yet, and the owner missed lines between the columns of a list. They
tried live versions on [the page of round 12](../questions/round-12/index.html). Four of the questions were not clear
there. The owner answered them after they were asked again in plain words.

## Decision

Columns:

- A pale line stands between two columns over the full height of the list, in `DataGrid` and in `DataTable`.
- That line is the handle for the width of a column. It shows as a handle when the mouse is over the header. The other
  columns give way, so the list always fits.

Keys:

- The key of an action stands on its button.
- The basic keys are the same in every panel, such as J for the next entry, K for the one before, / for the search and
  ? for the help. A panel adds letters for its own actions. Deleting for good never has a key.

Comments:

- `Popraw` and `Usuń` stand under a comment. Nothing stays in its place after a removal, and `Cofnij` brings it back.
- Only the author corrects or removes a comment. An administrator does not.

People and access:

- When a person may use none of the actions of a screen, the actions are not shown, and one sentence under the title
  says why. A single action that they may not use stays, faded, with its reason.
- After the end of a session the page is blurred until somebody signs in.
- When a different person signs in then, the unsaved changes of the first one are lost. The box says so before.
  (Replaced by [ADR 0010](0010-another-person-signs-in-on-the-sign-in-screen.md).)

Words:

- Taking a thing out of a set names the set, `Usuń z planu`. Destroying names the thing, `Usuń laptop`.
- The button for a new thing is `Dodaj plan`. `Nowy plan` is only the title of the form.

Browsers:

- A panel works in the browser versions of the last two years. An older one gets a page that says so.

## Consequences

- None of this is built when this record is written. The issues say what is.
- A list has more lines, and looks a little more like a spreadsheet.
- A person who does not move the mouse over the header does not learn that a column can be made wider.
- Buttons with a key are wider, also for a person who uses no keys.
- `Usuń z planu` and `Usuń plan` look alike, and only the second one destroys. Its red color and the question before it
  have to tell them apart.
- Links in the rows of a table have a defect in Safari before 27, so that is fixed before the rule about browsers
  holds.
