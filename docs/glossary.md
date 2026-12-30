# Glossary

One word for each idea, in docs, code and interface text. Add a term here before you use a new one. When the
list grows, split it into pages under `docs/glossary/` linked from this file, one per area, with the same entries.
`.baseline/check_repo.py` fails when an interface string or a product doc (`docs/`, READMEs) uses a word
that an entry lists under Avoid. A Markdown line that must quote one carries the comment `<!-- glossary: allow -->`.

Each entry is a third-level heading with these lines:

- **Status:** decided (the user chose it), in use (the docs use it consistently), undecided (the user
  chooses, so use the English term and report it) or not shown (the interface never names it).
- **Is:** what the term means.
- **Is not:** what it is easily confused with.
- **Avoid:** English words that must not stand for it, comma-separated. They are checked in the docs and
  in the English interface strings.
- **Avoid (pl):** the same for one interface language, named by its code (`pl`, `de`, `pt-BR`). They are
  checked only in that language's interface strings. A rule for `pl` also covers `pl-PL`.
- Optional: the term in each interface language, such as **PL:**.

For example (examples in code blocks are not rules):

```markdown
### Thread

- **Status:** decided
- **PL:** Wątek
- **Is:** a conversation about one matter, with its goal and scope.
- **Is not:** a task in a task tracker.
- **Avoid:** task, ticket
- **Avoid (pl):** zadanie, zgłoszenie
```

## Terms

### Panel

- **Status:** in use
- **PL:** `Panel`
- **Is:** a web app that shows and controls something real: a device, a server, a service.
- **Is not:** a part of a screen. That is a box, a column or a pane.

### Project

- **Status:** in use
- **Is:** one panel and the people who make it. It says what a thing is and what matters.
- **Is not:** Croft, which says how a thing is shown and how it behaves.

### Start

- **Status:** in use
- **Is:** the screen that answers what matters most now. It opens with a sentence, and is a `Page` with `state`.
- **Is not:** a queue, where a person goes through work, or the list of all things of one kind.

### Cell

- **Status:** in use
- **Is:** what one column says about one row: one value or one state.
- **Is not:** a place for markup or for a second line.

### Long text

- **Status:** in use
- **Is:** a text of more than 40 characters. A list cuts it at the end where it would take many lines, and a tip has
  the whole of it.
- **Is not:** a long list, which is a list of many rows.

### State

- **Status:** in use
- **PL:** `Stan`
- **Is:** what is true about one thing now, as a word with a tone that says how serious it is.
- **Is not:** a notice, which waits for a person.

### Box

- **Status:** decided
- **Is:** the white, bordered area that holds one group. Boxes never nest.
- **Avoid:** tile card

### Rows field

- **Status:** in use
- **Is:** a field of a form that holds a list of things which a person types. Each thing is a row of text that opens to
  fields of its own.
- **Is not:** a long list, where the person chooses from options that are there, or a table of saved things.

### Optional field

- **Status:** in use
- **PL:** `Opcjonalne`
- **Is:** a field that may stay empty. It says so after its name, and a field without the mark has to be filled in.
- **Is not:** a field that has a value from the start, which needs no mark.

### Ground

- **Status:** in use
- **Is:** the cool grey surface that boxes lie on.
- **Is not:** the right column, which is white.

### Right column

- **Status:** decided
- **Is:** the white panel at the right edge of the window, with details, the state beside a map, help, or the fields
  that change a thing or add a small one.
- **Is not:** the second column of a page, which lies on the ground and holds boxes.

### Tip

- **Status:** in use
- **PL:** `Dymek`
- **Is:** a short text on one thing, shown on hover, focus and tap: one sentence about a name or a value, or why a
  button cannot be used.
- **Is not:** help, which is longer or about the whole screen and lies in the right column. An error is not a tip
  either: it stays on the screen.

### One-time code

- **Status:** in use
- **PL:** `Kod`
- **Is:** six digits that the panel sends to a person, as the second step of signing in.
- **Is not:** a passkey or a password, and not the `Code` component, which shows an address or a number.

### Provider

- **Status:** in use
- **PL:** dostawca
- **Is:** an outside service that signs people in, such as a company account. The panel knows no password.
- **Is not:** a passkey, which a person signs in with in the panel itself.

### Notice

- **Status:** decided
- **PL:** `Komunikat`
- **Is:** something that waits for a person, collected from the whole panel in the list that the bell opens.
- **Is not:** a message, which belongs to one group and lies inside its box.

### Message

- **Status:** in use
- **Is:** a sentence with a mark about one group, inside its box: a problem, or the answer to a test.
- **Is not:** a notice, or the confirmation of an action, which lies at the bottom of the window.

### Copy button

- **Status:** in use
- **PL:** `Kopiuj`
- **Is:** the button beside an address, a key or an identifier that puts it into the clipboard.
- **Is not:** a button that makes a copy of data, such as a backup.

### Key

- **Status:** in use
- **PL:** `Klucz`
- **Is:** a value with which a program or a device proves who it is. A panel hides it at first.
- **Is not:** a passkey, with which a person signs in, or a password that a person chooses and types.

### File field

- **Status:** in use
- **PL:** `Plik`
- **Is:** a field of a form or a screen with a marked place to drop a file and a link to choose one. It lists the files
  with a state for each.
- **Is not:** the list of files of a copy or a disk, which is a table of things that are there.

### Download

- **Status:** in use
- **PL:** `Pobierz`
- **Is:** the export of a list: the app makes a file of the rows shown now or of all of them, and the browser saves it.
- **Is not:** a file field, which takes a file from the person, or the restore of a copy.

### Answer to a test

- **Status:** in use
- **Is:** what a test that the person started says: that the thing works, or what is wrong. A new test takes it away.
- **Is not:** a confirmation that an action was done, or a state that the panel watches.

### Accent

- **Status:** decided
- **Is:** the one colour a project chooses. It marks the main button, the selection and icons.
- **Avoid:** brand colour, primary colour

### Highlight

- **Status:** in use
- **Is:** one of up to three numbers at the top of a page, with a chart only where it adds something.

### Button

- **Status:** decided
- **PL:** `Przycisk`
- **Is:** something to press that runs or opens something. The usual one is light grey with a light edge. The main one
  has the accent as its fill.
- **Is not:** a field, which is white with a dark edge and holds a value.

### Filter

- **Status:** decided
- **PL:** `Filtr`
- **Is:** a choice above a list or a map that hides what does not match. It is grey without an edge.
- **Is not:** the same choice in a form or in a settings row. That is a field.

### Pill

- **Status:** in use
- **Is:** one chosen value of a filter or of a long list, shown after the filters or below its field, with its own
  remove button.
- **Is not:** a label, which says the state of one thing and cannot be pressed.

### Long list

- **Status:** in use
- **Is:** a list of more than 15 options to choose from. It has a search.
- **Is not:** a long table, which draws its rows in portions.

### Address

- **Status:** in use
- **PL:** `Adres`
- **Is:** the address of a page in the browser, which also holds the view of a list: filters, order, search and the
  open entry.
- **Is not:** the network address of a device.

### Bar

- **Status:** in use
- **Is:** the floating box of actions for the selected rows, at the bottom centre of a list.
- **Is not:** the bottom box, or the message with "Undo", which says what just happened and lies above both.

### Bottom box

- **Status:** in use
- **Is:** the one floating box at the bottom centre of the panel, with a row for each thing that goes on: the end of
  the session, the lost connection and unsaved changes. After the end of a session the same person signs in in it.
- **Is not:** a box, which holds a group on the page, or a dialog that asks something.

### Conflict

- **Status:** in use
- **Is:** a field that the person and somebody else both changed, with two different values, so that "Save" asks which
  one stays.
- **Is not:** a send that failed for another reason, or a change by somebody else of a field that the person left alone.

### Session

- **Status:** in use
- **PL:** sesja
- **Is:** the time for which the server takes a person as signed in.

### Running work

- **Status:** in use
- **PL:** `Trwa`
- **Is:** work that runs for minutes or longer, such as a copy. A turning mark beside the bell stands for it and
  opens the list with its progress.
- **Is not:** a notice, which waits for a person. A button that works is not running work either.

### Panel search

- **Status:** in use
- **PL:** `Szukaj w panelu`
- **Is:** finding a thing of the whole panel by its name, from the magnifier in the corner.
- **Is not:** the search field of a list or a map, which finds only there.

### Timeline

- **Status:** not shown
- **Is:** marks on a line that show what happened to one thing and who did it, newest first, each step with its hour.
- **Is not:** comments, which people write.

### Moment

- **Status:** in use
- **Is:** a point in time as the app gives it: a `Date`, or a date with its zone, or one of which only the day counts.
  The library writes it.
- **Is not:** the text that a person reads, such as "5 min temu".

### Time zone

- **Status:** in use
- **PL:** `Strefa`
- **Is:** the place by whose clock an hour is meant. A field names it only when its clock differs from the person's own.
- **Is not:** the offset alone, such as `GMT+2`, which changes twice a year.

### Sheet

- **Status:** not shown
- **Is:** a panel at the bottom of a phone that rises over the screen, such as the filters of a list, a long list of a
  field or the column of a map.
- **Is not:** a bar, which holds one row, or a dialog, which asks before something happens.

### Package

- **Status:** in use
- **Is:** the packed file of one version of Croft, which an app installs: the library, the checks, the HIG and the
  skill.
- **Is not:** one of the packages that Croft depends on.

### Skill

- **Status:** in use
- **Is:** a page that a coding agent loads before a kind of work and that gives the order of it.
- **Is not:** the HIG, which holds the rules. A skill leads to them and repeats none.

### Column handle

- **Status:** not shown
- **Is:** the line between two names in the header of a `DataGrid`, which a person drags or presses to change the width
  of the column before it.
- **Is not:** the line between two cells below the header, which only says where a column ends.

### Least width

- **Status:** in use
- **Is:** the width under which the library does not make a column: its widest number, time or state, or else enough of
  its text to tell the rows apart.
- **Is not:** the starting width, which the project may give with `width`.

### List in parts

- **Status:** in use
- **Is:** a list that a server gives one part at a time. The list asks for the next part while the person scrolls.
- **Is not:** a long list whose rows are all in the app, which is only drawn in portions, or pages with numbers.

### Selected row

- **Status:** in use
- **PL:** `Zaznaczone`
- **Is:** a row whose checkbox is on, for one action on many rows.
- **Is not:** the open entry, whose details are beside the list.
