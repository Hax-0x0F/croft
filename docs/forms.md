# Forms

Rules for fields and forms. They are part of the [HIG](../HIG.md), and each says who holds it in the same way:
**types**, **test** or **person**.

## Which field

| The value | Field |
|---|---|
| A short text, or a long one | `TextField` |
| A number with a unit | `NumberField` |
| A list of things that each have fields, such as the items of an order | `RowsField` |
| One of several short names, or of a long list | `SelectField` |
| One of two to five that each need a sentence | `ChoiceField` |
| Several of a few, or of a long list | `CheckboxField` |
| Yes or no | `Checkbox` |
| A day | `DateField` |
| An hour, a day with an hour, a range with hours | `TimeField`, `DateTimeField`, `DateTimeRangeField` |

(person for the choice)

## One of a few with sentences

- **The names are joined fields, and the sentence of the chosen one stands below.** While nothing is chosen, no
  sentence stands there. A screen reader has each sentence on its name. The project gives: the names, the sentences and the value.
  (types)
- **Names that do not fit in one row become a list**, with the sentence below in the same way. Joined fields hold up to
  four names, and their characters plus 3 for each name make at most 39: two names of 33 characters together, three
  of 30, four of 27. That is what a phone of 390 px has room for. The library counts the characters and does not
  measure them, so a field looks the same on every screen. On a narrower phone a long name takes a second line.
  (types for five at most, test for the count)

## Long lists

- **A list of more than 15 options has a search:** capitals and Polish marks do not count, and every word must be
  there. It is so in a field and in a filter. In a field of several values the chosen ones stay below it, each with
  its remove button. On a phone the list is a sheet at the bottom, like the menu and the filters. The keyboard waits
  until the person presses the search, and the sheet then stands above it. Fifteen is our choice, nobody measured it.
  (types, test for the place of the sheet)

## Rows that repeat

- **A row is text with "Change".** It opens its fields in place, one row at a time, and "Add" opens a new row at the
  end. An empty list shows the fields of a new row. The project gives: the fields of a row, how a row reads as text,
  its sum or that there is none, and the words. (types)
- **The open row changes the list at once**, so "Save" of the form takes what is typed in it. The button of the row or
  Enter closes it. "Cancel" or Escape brings back what the row held, and takes a new row away. "Save" drops a new row
  in which nothing was typed, and that row does not stop it. In an empty list the row stays. (test)
- **A row is checked like a form.** A new row says nothing before its "Add" or the "Save" of the form. While a row is
  wrong, "Save" does not send: the open row stays, or else the first wrong row opens, and the focus goes to its field.
  A closed row shows its first error under its name. An error of the whole list, such as that it is empty, stands
  under the list. It does not stop "Save", like the error of another field, so the project checks it before it sends.
  The project gives: what is wrong in a row and in the list.
  (types for the check of a row, test for the focus)
- **What the server says about a row belongs to the row as it was sent.** The first refused row opens. The project
  leaves the answer out once the row changed, so that the next "Save" can send. (person)
- **"Remove" is in the open row**, and "Undo" at the bottom of the window brings the row back to its place. (test)
- **The focus goes where the person goes on:** to the first field of an opened row, to "Change" of a finished one, and
  after "Remove" to "Change" of the next row, or to "Add". (test)

## What may stay empty

- **Fields that may stay empty are marked, the others are not.** Such a field says `(optional)` after its name. In an
  ordinary form most fields are required, so this way has the fewer marks. It holds for every form of a panel. A
  `SelectField` always has a value, so it takes no mark. The project gives: `optional` on the fields that may stay
  empty. (types for the mark, person for giving it)

## Numbers

- **A number stands with its unit, and its limits are in the hint** before the person types. A least value of 0 with no
  greatest one is not said, because it tells nothing, and it still holds. A decimal comma and a point both work, and
  spaces group thousands. In a Polish panel thousands get a space from `10 000`. In an English panel `1,000` cannot be
  read, because the comma may stand for thousands, and the field says so. A number that cannot be read, or is past a
  limit, stops "Save". The project gives: the unit, the limits and whether only whole numbers count. (types for the
  unit, test for reading)

## Where a thing is edited

| What changes | Where | Built with | Who holds it |
|---|---|---|---|
| A switch or a choice outside a page of settings | in its place, at once | `Row control` | person |
| A value on a page of settings | in its place, in force after "Save" in the bar | `Page save` | types for the bar, person for holding it back |
| A few values of a thing on screen | the right column, while the page or list stays in view | `EditPane` | person |
| A new thing with up to six fields | the right column, where "Save" says what it does, such as "Add" | `EditPane` with `submit` | person |
| A new thing with more fields, or an edit that needs more room than a column | a page of its own | `Page back`, `Form` | person |

Nothing is added or changed in a dialog ([ADR 0005](adr/0005-twelve-situations.md)).

**A field in a row** (`Row control`) goes by the name of the row. The label of the field is there for screen readers,
and the hint and the error stand under the row. The mark of a field that may stay empty stands after the name of the
row. A group of controls, such as a day with an hour or a few checkboxes, keeps its name, hint and error inside the
row. The project gives: the same words for the row and the field. (test for the layout, person for the words)

**"Save" in the right column sends only the fields that the person changed** (`useEdit`), so that it does not undo
what somebody else changed in the others. A field that the person did not touch follows the saved value while the
fields are open. Two people who change the same field are not settled. The project gives: the thing as it is now.
(types for what `onSave` gets with `edit`, person for using `edit`)

## A key

A key is a value with which a program or a device proves who it is.

- **A key is hidden at first** (`Code copy secret`), in `Facts` or in a `Row`. "Show" shows it and "Hide" takes it
  back. The copy button copies it without showing it. While it is hidden the page does not hold it, so a screen reader
  cannot read it, and it is hidden again when the screen opens again. When the browser refuses to copy, the library
  says to show it, and then selects it. The dots are the same for every key, so they do not tell its length. The
  project gives: which values are keys, and their names. (types for the buttons, test for the page, person for which
  values)
- **A key that is shown only once**, after it was made, is the same part with `secret="once"`: it is shown at once,
  with a sentence that says that it cannot be read again. The project gives: that it is such a key, and takes it away
  when the person is done with it. (types for the look and the sentence, person for taking it away)
- **Replacing a key** is an action of the app with `danger`, because the old one stops working. The question says what
  stops until the new one is in place. (person)

A key that a person types is a `TextField type="password"`.

## When a field is checked

- **On "Save", then while the person corrects.** A field says nothing while the person first types in it. "Save" shows
  what is wrong and moves the focus to the first such field. A refused field is then checked with each change. A field
  that was fine waits for the next "Save". An answer that comes later, such as that a name is taken, shows when it
  comes. The project gives: `error` whenever the value is wrong. The library decides when it shows. (test)
- **A page of settings holds the same rule** with the "Save" of its bar (`Page save`). Text that cannot be read counts
  as a change, so the bar is there also while the saved value is empty. "Discard" and a save that empties the bar begin
  again: no field shows an error until the next "Save", and "Discard" also takes away the text that could not be read.
  Only such text stops `onSave`, as it stops `onSubmit` of a form. The project gives: its own check of the other errors
  before it sends. (test for the library's part, person for the check)
- **Where there is no "Save"**, such as a filter or a row of a list, the error of the app shows as it is given, and text
  that cannot be read shows when the person leaves the field. The same holds for a field in a list or a dialog that a
  page of settings opens: it does not wait for the bar. An `EditPane` has its own "Save". (types for the library's own
  errors, person for the app's)

## Time

- **An hour is typed or chosen.** `TimeField`, `DateTimeField` and `DateTimeRangeField` read `9`, `930` and `9:30`.
  A button opens a list of every half hour, at the hour of the field, or at the half hour before it, and at 08:00
  while there is none. Arrows move by one, Page Up and Page Down by three hours, Home and End to the ends. Other
  minutes are typed. An hour is written as `14:05`. A range ends later than it begins. The project gives: the names of
  the fields and today. (types, test for the keys)
- **A field for a day or an hour is as wide as what it holds**: a date, an hour or the text of the empty field,
  whichever is widest. So it keeps its width when it gets a value, also in a row and in the right column. A long text
  of an empty field wraps before the field gets wider than the form. (types, test for the width)
- **A range names its day once**, then "from" and "to" (`DateTimeRangeField`). One press adds a second day, and
  another takes it back, which puts both ends on the first day. A value of two days opens with both. Each control has
  its name above it, so an hour that wraps under its day on a narrow phone still says what it is. (types)
- **The clocks change twice a year.** A day with an hour that does not exist is an error. An hour that comes twice is
  a question, and until the person answers it the field has no value. Nothing is guessed. (types for the fields, test
  for the two nights in Warsaw)
- **The zone is named only when it is not the person's own.** The project gives `zone` when the hours are meant in
  another place, such as the office where the work happens. (types for the naming, person for giving the zone)
- **Text that cannot be read as a value stops "Save"**, so that nothing is sent without it. The field says what is
  wrong. (types)

## Sending

- **A form is not sent twice.** While what was sent waits for an answer, the button of a `Form` or an `EditPane` turns,
  and neither it nor Enter sends again (`busy`). The project gives: `busy` from the press until the answer. (types for
  the button and Enter, person for giving `busy`)
- **The reason of a failed send has one place** (`error`): above the buttons of a `Form` or an `EditPane`, where in the
  right column it stays in view with them, and in the bar of a page of settings. A screen reader reads it when it comes.
  It goes away while the next send is on its way, and after a press that a field stops. The fields keep what was typed.
  The focus goes to the first field with an error, otherwise it returns to where it was. The project gives: a sentence
  that says what happened and what to do. (types for the place, person for the sentence)
