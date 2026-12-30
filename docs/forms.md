# Forms

Rules for fields and forms. They are part of the [HIG](../HIG.md), and each says who holds it in the same way:
**types**, **test** or **person**. [In code](#in-code) says how an app writes three of them.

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
| A file or several | `FileField` |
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

Nothing is added or changed in a dialog ([ADR 0005](https://github.com/Hax-0x0F/croft/blob/main/docs/adr/0005-twelve-situations.md)).

**A field in a row** (`Row control`) goes by the name of the row. The label of the field is there for screen readers,
and the hint and the error stand under the row. The mark of a field that may stay empty stands after the name of the
row. A group of controls, such as a day with an hour or a few checkboxes, keeps its name, hint and error inside the
row. The project gives: the same words for the row and the field. (test for the layout, person for the words)

**"Save" in the right column sends only the fields that the person changed** (`useEdit`), so that it does not undo
what somebody else changed in the others. A field that the person did not touch follows the saved value while the
fields are open. A field that both changed is asked about ([Two people](#two-people-and-the-same-field)). The project
gives: the thing as it is now. (types for what `onSave` gets with `edit`, person for using `edit`)

## Two people and the same field

- **A save over somebody else's newer value asks first.** When the person and somebody else both changed a field since
  the person began to change it, "Save" opens a dialog and sends nothing. With one field, the dialog shows both values
  and who saved and when, with "Cancel", "Take the other one" and "Save mine". "Take the other one" puts that value
  into the field and sends nothing: the person's other changes wait for the next "Save". With several fields each has
  its own choice, nothing is chosen at first, and "Save" with a choice missing says so at that field. When the person
  takes the other value of every field and has no other change, nothing is sent
  ([ADR 0011](https://github.com/Hax-0x0F/croft/blob/main/docs/adr/0011-a-choice-for-each-field-that-two-people-changed.md)).
  The project gives: `Conflict` among the fields, who saved last and when, and the name and text of each field. (types
  for the names and texts, person for placing `Conflict`)
- **Some changes are not a conflict:** a field that only one person changed, and one where both ended at the same
  value. A list, such as the rows of a `RowsField`, is one value, and `null` is the same as a missing value. A value
  that the person's own "Save" sent with `busy` asks nothing either, also when they typed on while it was on its way.
  A save that was refused does not count. A person who goes back to what they started from, after somebody else saved
  another value, has changed the field. (test)
- **Closing the dialog keeps what was typed and sends nothing**, and the next "Save" asks again. A choice counts for
  the value it was made against: a still newer one has none. (test)
- **The server has to refuse a save over a newer version.** The library only compares what the app holds. After a
  refusal the app gives the newer value, and the dialog opens by itself unless the person has typed since. (test for
  the dialog, person for the refusal)
- **A refusal is never silent.** When only the other person changed the field that the server refused it over, there
  is nothing to ask, and `edit.clashes` is empty. So the server compares only the fields that were sent. Otherwise the
  app gives `error`, or sends again when `edit.clashes` has nothing in it. (person)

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

## A file

- **A marked place to drop a file, with a link to choose one** (`FileField`). The field is a real file input, which
  the keyboard reaches with Tab and opens with Enter or Space. Dropping is a second way and never the only one. A
  touch screen only says to choose. The project gives: the name of the field. (types for the look, test for the
  keys)
- **The allowed kinds and the largest size stand in the place**, before the choice. A file of another kind or a
  larger one is not taken and says why, also when it is dropped. A field for one file refuses several at once. The
  library checks the ending of the name and the size, so the server checks again. The project gives: the endings and
  the largest size. (types for both, test for the refusal)
- **The app sends the file, and says how it gets on**: chosen and not yet sent, on its way with its percent, failed
  with a sentence and "Try again", or sent. The X beside a file stops it while it is on its way, and otherwise removes
  it. A sentence says what was removed once the file has left the list, not at the press. A screen reader hears each
  change. The project gives: the state of each file, what to do about each, and the sentence of a failure. (types for
  what each state needs, person for true states)
- **What else is wrong with a file**, such as content that the app cannot read, is the error of the field (`error`).
  The project gives: the sentence. (person)
- **A file that replaces something** is chosen first and sent by a button with `danger`, which asks. A file that only
  adds something is sent at once. (person)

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

## In code

### Key

`<Code copy="access key" secret>{key}</Code>` hides the value at first, with "Show" and a copy button that copies it
without showing it. `secret="once"` shows it at once, with a sentence that it cannot be read again: use it for a key
that was just made, and remove the component when the person is done. The rules are in [A key](#a-key). Hiding keeps
the value off the screen and away from a screen reader. It does not protect it from the browser: the app holds it, so
send it to the page only to a person who may read it.

### Two people

```tsx
const edit = useEdit(task)

<EditPane title="Change the task" edit={edit} busy={busy} onSave={save} onClose={close}>
  <TextField label="Name" value={edit.draft.title} onChange={(title) => edit.set({ title })} />
  <DateField label="Due" optional value={edit.draft.due} onChange={(due) => edit.set({ due })} today={today} />
  <Conflict edit={edit} by={{ who: task.changedBy, at: task.changedAt }} fields={{
    title: { label: 'Name', text: (title) => title },
    due: { label: 'Due', text: (due) => (due ? f.day(due) : '') },
  }} />
</EditPane>
```

A `Form` and a page with `save` take the same fields and the same `Conflict`. A `Form` gets `changed={edit.changed}` and
sends `edit.changes` in `onSubmit`. `Page save` gets `changes: Object.keys(edit.changes).length`, sends `edit.changes`,
and takes `onDiscard: edit.discard`.

- `fields` names every field of the type of `useEdit`. When the thing holds more than the fields change, give the type
  of what they change: `useEdit<Pick<Task, 'title' | 'due'>>(task)`. An empty text shows as "None".
- Give `useEdit` what the server holds, not what was just sent. A refused save would otherwise lose what was typed,
  and so would an optimistic update that is rolled back.
- Give `busy` until `useEdit` has the saved value. A value that comes after it, or a save without `busy`, asks about
  the person's own value when they typed on.
- When the server changes a value as it saves it, such as a trimmed name, give the saved value to `edit.set` in the same
  update. Otherwise the dialog asks about the person's own save.

Limits: the dialog names whoever saved the thing last, also when somebody else changed the field before that. A field
that the person has not touched yet just shows a newer value, and changing it after that asks nothing. A field that the
person puts back to what it was while their save is on its way shows what was saved. Checked in the Chromium and WebKit
of Playwright: not in Safari, on no phone and with no screen reader.

### File field

```tsx
<FileField label="Attachments" multiple kinds={['.pdf', '.jpg', '.png']} maxMB={10} files={files} onAdd={send} />
```

`onAdd` gets only the files that passed the check of kind and size, and the app sends them. The app keeps the list:
each file has `id`, `name`, `size` in bytes, `onRemove` and a `state` of `'chosen'`, `'sending'` (with `percent` when
the server says), `'failed'` (with `error` and `onRetry`) or `'sent'`. Without `multiple` the list holds one file at
most, and `onAdd` gets one: put it in the place of the old one, and stop an upload that the old one had. `onRemove` of a
file on its way has to stop its upload. Rules are in [A file](#a-file).

Limits: the kind is the ending of the name, `.jpg` also lets `.jpeg` through, and MB means 1 000 000 bytes. A file that
is dropped beside the marked place is opened by the browser, as on any page. A file field has no switched-off state:
while nothing can be sent, say why in `error` or fail the file. Checked with dropped files that a script made, in the
Chromium, Firefox and WebKit of Playwright: not with a drag from the file manager of a system, not in Safari, on no
phone and with no screen reader.

### Rows field

`RowsField` is a list of things in a form: each row is text with "Change", and opens to its fields in place. The rules
are in [Rows that repeat](#rows-that-repeat).

```tsx
const [items, setItems] = useState<readonly Item[]>(saved)

<RowsField
  label="Items" add="Add item" rows={items} onChange={setItems} rowKey={(i) => i.id}
  blank={() => ({ id: crypto.randomUUID(), name: '' })}
  text={(i) => ({ name: i.name })} sum={false}
  check={(i) => ({ name: i.name ? undefined : 'Enter the thing.' })}
  fields={(i, set, error) => <TextField label="Thing" value={i.name} onChange={(name) => set({ name })} error={error.name} />}
/>
```

- `rows` changes while the person types, so compare it with what is saved for `changed` of the `Form`.
- `rowKey` must stay the same while a row is changed. Do not make it from typed text.
- `text` gives the `name` of a row, and also `about` (a few gray words) and `value` (its end, such as a cost).
- `onSubmit` is not called while `check` finds something in a row. The `error` of the list does not stop it, so check
  the list in `onSubmit`.
- An answer of the server belongs to the row object it refused. A changed row is a new object, so the answer goes:

```tsx
const [refused, setRefused] = useState<{ row: Item; why: RowErrors<Item> }>()
// in RowsField:
check={(i) => ({ ...wrongIn(i), ...(refused?.row === i && refused.why) })}
```

Limits: for up to about 50 rows, all drawn. No ordering by dragging, no pasting of several rows, no editing as in a
sheet, and no `RowsField` in a row of another. Two of them in one form show their "Undo" in the same place.
