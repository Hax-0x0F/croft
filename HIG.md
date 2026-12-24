# HIG: shared rules for panels

These rules are for web panels of any kind: devices, backups, orders, bookings, a home. They are not for one trade.
All panels have one character.

Each rule says who holds it: **types**, **test** or **person**.

## What wins when rules conflict

1. **True state before fast state.** The panel shows what is, not what it sent.
2. **Accessibility before decoration.** WCAG 2.2 AA is the minimum, not an extra.
3. **What matters most now before the full data.** The rest is one click further.
4. **Word before color.** Color helps to find a thing. The word says what happens.
5. **The same way before a better way in one place.** An improvement goes into the library or nowhere.

## What Croft decides and what a project decides

Croft decides **how a thing is shown and how it behaves**. The project decides **what the thing is and what matters**.
The library holds what nobody should decide again: pixels, colors, keyboard and focus.

**The test:** would the answer change if this vacuum panel became a backup panel? If yes, the project decides. If no,
the answer is in these rules or in the library.

| Question | Croft decides | The project decides | Vacuum | Backups |
|---|---|---|---|---|
| What is a problem? | its color, its mark and its place | when it is one, and how serious | filter not cleaned for 6 weeks | no copy for 3 days |
| What can a person do? | how a button looks, how the panel asks first or offers undo | the actions, their order, and which of them destroy or overwrite | clean the kitchen | restore over existing files |
| Which numbers are on top? | the place, the size, three at most | the numbers | area cleaned, battery | devices with a fresh copy, free space |
| What is in a list? | how rows, sorting and filters look and work | the entries, the columns, the first order | rooms in cleaning order | copies, newest first |
| Which screens are there? | the screen types | the screens, and the question each one answers | a map of the home | a list of devices |

Of the look, a project chooses only the logo, the accent and the picture on the sign-in screen. It also chooses
whether the sidebar has a tint of the accent or the accent itself. Of the buttons, only a main button has the accent
as its fill, so with a green accent it is green. No other button can be. A chosen day in a calendar has the fill too,
because it is a selection.

Below, **The project gives** names what a rule needs from you. Where the rule says so, the code does not compile
without it.

**If Croft does not say it and you are not sure, ask the user.**

**When a rule does not fit or a part is missing,** do not work around it in the app with a component, a color or a
size of your own. Tell the owner of Croft, in an issue or in your report: the rule or the part, the screen, and what a
person cannot do without it. Until [the rule changes](#how-a-rule-gets-in-changes-and-leaves), follow it. A missing
part is added [to the library](README.md#changing-the-library), never in the app.

## Before you build a screen

Write down three things: what the person does here, what they need for it, and what you remove. Then select the screen
type. The project gives: the question that each screen answers.

**A screen answers one question** from the table. An old screen is not a plan: when it answers two, it becomes two
screens. Work to go through is a Queue, and Start shows only the first of it. The project gives: what comes first in
the work. (person)

| Question of the person | Screen type | Built from | Width | Example |
|---|---|---|---|---|
| What matters most now? | Start | `Page state highlights aside`, `Section` | two columns | [`demo/screens.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/screens.tsx), `Overview`, and [`demo/tasks/screens.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/tasks/screens.tsx), `Mine` |
| What do I have? | List | `Page`, `DataTable` | as two columns | [`demo/screens.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/screens.tsx), `Devices` |
| What is known about this thing? | Details | `Page back aside`, `Section`, `Facts`, `Rows` | two columns | [`demo/screens.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/screens.tsx), `DevicePage` |
| How do I add what has many fields, or change much of a thing? | Form | `Page back`, `Form` | narrow | [`demo/vacuum/screens.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/vacuum/screens.tsx), `PlanForm` |
| How must it work? | Settings | `Page save`, `Section`, `Rows` | narrow | [`demo/screens.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/screens.tsx), `Settings` |
| What do I do now? | Queue | `Workbench`, `DataGrid`, `Pane` | whole window | [`demo/tasks/list.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/tasks/list.tsx), `TaskList` |
| Where is it and what does it do? | Map | `MapScreen`, `MapCanvas` | whole window | [`demo/vacuum/main.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/vacuum/main.tsx) |
| How do I get in? | Sign in | `SignIn`, in place of `Shell` | whole window | [`demo/door.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/door.tsx) |

**The screen type sets the width.** The library reads it from the components, and there is no setting for it.
Two columns take up to 1264 px, settings 864 px and a form 640 px, all centered beside the menu. The title, the
main button and the boxes share both edges. (types)

**Two columns:** put groups of less weight in `Page aside`. They stand on the right in a wide window and below the
other groups in a narrow one. The numbers from `highlights` go over both columns. A page with data but without `aside`
stays as narrow as settings, so that it does not look half empty. The project gives: which groups have less weight.
(types for the place, person for the choice)

## Look

- A **group** has its name above a white box with a light shadow. A box is never inside a box. The project gives: the
  groups and their names. (person)
- **One ground.** The page, the list of a queue and the map lie on the same cool gray ground, without bars. The content
  is in white boxes. Only the right column and the form side of the sign-in screen are white themselves. (types)
- **The right column** holds the details of an entry, the state beside a map, help, or the fields that change a
  thing or add a small one. It is one white panel from the top of the window to the bottom and to its right edge, with a line on its
  left. Lines divide its parts, not boxes. The title and the close button stay at the top, the actions at the
  bottom. Fields have no close button: "Save" and "Cancel" are at the bottom. There is never a second column. In a
  narrow window the details cover the list, the fields lie over the page, and the column of a map is a sheet at
  the bottom. (types)
- The **top right corner** belongs to the whole panel: from the left the search, running work, the bell and help. It
  has no bar. Running work is there only while something runs, so the magnifier moves when work starts and ends. On
  a phone the account is not there.
  When the right column is open, the corner stands to the left of it and covers nothing. On a narrow phone the title
  stays beside the corner: a long title, or a long way back, wraps in the room that is left. (types)
- **The tools of a list or a map** have their own row under the title, in line with the box. They act on the box, and
  the corner acts on the whole panel, so the two never share a row. A `Workbench` takes them as `search`, `add`,
  `tools`, `filters` and `fresh`. Its `add` is not a main button. The search field is as wide as its hint, from 220 to
  360 px, and on a phone as wide as the buttons leave. A hint that does not fit ends in "…". The project gives: an icon
  for `add`, because on a phone only the icon stays. A `DataTable` on a `Page` takes `search`, `filters` and `download`.
  Its row stands above its box, in a group under the name, and holds all that hides its rows. A group has one such
  table. A list to look things up in stays a `Page`. One to work through, with details beside it or actions on many
  rows, is a `Workbench`. (types for the row, person for one table and for the screen type)
- The **account** is at the bottom of the sidebar, with name and role, or only the avatar when the sidebar is
  folded. It stays there when a long menu scrolls. A phone has no sidebar, so there it is the last group of "More" in
  the menu, under its name: the avatar with name and role, which is not a link, then what the account offers. An
  item that leads somewhere or runs something closes the sheet. After an item that runs something "More" gets the
  focus back, unless the action moves it. The project gives: `account` of `Shell`. (types)
- The **sidebar** has a tint of the project's accent, or the accent itself (`side: 'solid'`). Its text has full
  contrast, and the current item has a white pill. The person can fold the sidebar to icons, and the panel remembers
  it. In a medium-width window it folds by itself. Folded icons show their name on hover and on focus. The project
  gives: the tint or the accent, once, in `defineBrand`. (types)
- **Gray means press, white means fill in.** The usual button has a light gray fill and a light edge. A field is
  white with a dark edge. So nobody has to read a label to know which of the two it is. (types)
- **Red is only for what destroys or overwrites**, such as deleting, or restoring over existing files. The button has
  a red edge and red words on the same gray, because white with a red edge is a field with an error. The button that
  confirms it in the dialog is all red. Anything else that needs a confirmation is not red. The project gives:
  `danger`, whether the action destroys or overwrites. A `ConfirmButton` or a `question` does not compile without it.
  (types for the look and for the answer, person for the right answer)
- **A button that cannot be used** keeps its shape, loses its fill and fades. A button that works (`busy`) keeps its
  look and shows a spinner, so that the two never look the same. (types)
- **Filters above a list or a map** are gray without an edge. They are quieter than a button, because they matter less.
  `Select` looks like this in the `tools` of a `Workbench` or a `MapScreen`, and like a white field in a form, a row
  or the sheet of filters on a phone. The place decides, and there is no setting for it. The search field stays
  white. (types)
- **Buttons and fields are 32 px high**, with letters of 14 px and icons of 16 px. Menu items in the sidebar, the
  corner and the account are larger, because they stand alone. On a touch screen all of them are at least 44 px. Letters
  in a field are 16 px there, so that iOS does not zoom in. (types)
- A **choice of one of 2-4 short names** is a row of joined fields, with the selected one in the accent color. For more,
  use a list. When each choice needs a sentence, the sentence of the chosen one stands below (`ChoiceField`), five at
  most, and names that do not fit in one row become a list. The project gives: the names and the sentences. (types)
- **State:** a problem in one word has a colored label, a number has only the color, and a sentence is plain text with
  a colored mark, because a whole sentence or bar on red tires the eyes. What works is gray text. `Status` selects the
  form. It treats a text of more than 14 characters as a sentence. The project gives: what is a problem, and how
  serious it is: the `tone` of a `Status`, a `MapNode` or a `MapLink`, or the `limits` of a `Meter`. None of them
  compiles without it. (types for the look and for the answer, person for the right answer)
- Only things of the same kind stand **side by side**. An action button and a list expander are two places. (person)
- An **icon** stands next to the name of a row, an action or a menu item. It stands alone, without a word, only
  where all people know it: search, close, expand, zoom, copy. It always has a name for the screen reader. (person)
- The **font** is the system font. Addresses, numbers and versions have a fixed width: `Code`, and in a table `code`
  or `numeric`. Sentences and names never do. The project gives: which values are of this kind. (person)
- **Number before chart.** `Highlights` shows up to three of the most important things. It always shows a number. It
  shows a chart only when the chart says more: a part of a whole, or a change over time. A plain count stays a number.
  The project gives: which numbers matter, and when one is a problem. Each number has a box of its own, with the
  number on the left and the chart on the right, and the last box is as wide as the right column below. (types, person)
- A **large chart** over time is standing bars with an axis. A comparison of things is lying bars, each with its
  value. Both have their values in a table below (`Chart`). (types)
- **Sign-in** has the accent on the left and the fields on white. The accent side has the name and room for a picture
  of what the panel is about. A phone shows only a strip with the name. In the dark theme the left side is a tint of
  the accent, because a pale accent over so much room would glare. The project gives: the name, and if it wants, a
  logo and a picture. (types)
- **Color** outside labels and messages is one brand accent. Exception: rooms on a map are pastel, to tell neighbors
  apart. (test: raw colors)
- **Density** is the same in all panels: rows of a queue are 42 px, rows of settings at least 46 px, and lines
  separate them. There is no density switch. (types)

## Behavior

- **Start opens with a sentence** about what matters most now, and the button leads there. When nothing waits, the
  sentence says that too. The project gives: what matters most. In a panel that watches something it is the worst
  problem, in a task panel the next thing to do. A mark stands beside the sentence only when it is about a state:
  `Page state` asks for a `tone`, or for `false`. A new panel, with no data yet, opens with one sentence and one
  button for the first step, and nothing else. Each next step takes its place. (types for the mark, person for the
  sentence)
- **Start is short.** It shows at most 5 rows of a list and a link to the whole list, with their number: "Show all
  (46)". It has no paging. Five is our choice, nobody measured it. A `DataTable` on a `Page state` draws 5 rows and
  takes the address of the whole list in `allHref`. When there are more rows and no `allHref`, it stops with an error
  in development, and a build for production says how many of them it shows. The project gives: all the rows, in the
  order that puts what matters first, and `allHref`. (test for `DataTable`: the library checks it in development,
  person for `Rows` and every other list)
- **Notices** from the whole panel collect in the bell in the corner, worst first. Among equally
  serious ones, the order of the project stays. The project gives: the notices, and how serious each is. They open in a
  list under the bell, over the page, and the bell stays marked. The list closes with Escape, with a click
  beside it and when you follow a notice. Each one leads to the place where you can solve it. A page shows at
  most one problem of its own, under the title. `Message` is about one group and lies in it. The list holds only
  notices: work that still runs has a mark and a list of its own. (types, person)
- **The whole panel is searched from the magnifier** in the corner, or with Ctrl K and ⌘ K (`Shell search`). The
  results are in a list below it, under a heading for each kind, with their number. At most four of a kind show.
  Capitals and Polish marks do not count. Arrows move, Enter opens, Escape closes and gives the focus back. A panel
  with nothing to find has no magnifier. The search field of a list stays: it finds only in that list. The project
  gives: what can be found, its kind, what tells it apart, and where it leads. (types for the list and the keys,
  person for the entries)
- **Help has its own place.** One short sentence about one thing is a tip on that thing (`Tip`, or `tip` on a
  `Row`), and a dotted line under the name or the value says that it is there. Longer text, and text about the
  whole screen, is only in `Shell help`, separate for each screen. Errors and data for a decision stay on the
  screen. Help opens in the right column, because people read it while they work. It takes the place of the details
  or the fields, and they come back when help closes or when the person opens an entry or starts to edit. The
  project gives: the sentence of a tip, and the explanations for each screen. (types, person)
- **Actions in the right column** take one row at the bottom. Two stay in view. The rest go into the "More" menu, also
  when they ask for a reason or a confirmation. When the row is too narrow, the icons go first, then the second
  button. The project gives: the actions in the order of use, to `Pane actions` or `MapScreen side`. (types for the
  row, person for the order)
- **One main button at a time.** It has the accent as its fill. `Button` cannot be the main one. A page with a
  form gets no `action`. A page with `save` has its main button in the bar. While fields are open in the right
  column, their "Save" is the main button. Any other one, such as the `action` of the page or the "Save" of the bar,
  turns gray like a usual button and still works. It has the accent again when the fields close. The project gives:
  the one action that matters most on each screen. (types for `Button`, `save` and the gray, test for the form)
- **What cannot be used says why.** A button, a menu item or a switch that cannot be used stays in the order of the
  keyboard, and a tip says why on hover, on focus and on tap. When it is about permission, the tip also says who can
  do it. `disabled` takes that sentence and not `true`. A button that works (`busy`) needs no reason. The project
  gives: why, and who can. (types for the reason, person for the right words)
- **Fields and forms** have [rules of their own](docs/forms.md): where a thing is edited and how a form is sent. A few
  values of a thing on screen change in the right column, and "Save" there sends only what the person changed. A new
  thing with up to six fields is added there too, more on a page of its own, and no form opens in a dialog. The project
  gives: the fields, their names and the word of the button. (types, person)
- **A list of things that a person types**, such as the items of an order, is a `RowsField`: each row is text and
  opens to its fields in place ([rules](docs/forms.md#rows-that-repeat)). The project gives: the fields of a row and
  how a row reads as text. (types)
- **A field is checked on "Save"**, not while the person first types. After that, a field that was refused is checked
  again while the person corrects it, and text that cannot be read as a value stops "Save". The project gives: what is
  wrong with a value, at all times and not only after "Save". (test)
- A **command to a device** changes the button at once (sending, waiting). It changes the state only after the effect.
  Words name a missing answer. Nothing is sent again by itself. The project gives: how long to wait for an answer.
  (person)
- **A lost connection** shows one bar at the bottom center, the same on every screen: "No connection since 09:42"
  and "Connect now" (`Shell lost`). The app switches off what cannot be sent. The project gives: the time of the
  data on screen, how to try again, and what it switches off. (types for the bar, person for switching off)
- **Work that runs for minutes or longer** shows a turning mark beside the bell on every screen, only while it runs.
  The mark opens its own list, "Running", with the progress, the time left and "Stop" when the work can stop
  (`Shell work`). With motion turned off the mark stands still. When the work ends, the app takes it away and puts the
  result into the notices. The page of the thing shows the progress too. The project gives: the name, the percent and
  the time left when they are known, and how to stop. (types for the mark and the list, person for the rest)
- **A test that the person started** answers in its group: a green mark and a sentence, such as "The connection works"
  (`Message tone="ok"`). A new test takes the old answer away while it runs. What an action did is said in the `Toast`
  at the bottom. The project gives: the sentence and what was tested. (types for the look, person for the rest)
- **A value that people carry elsewhere** (an address, a key, an identifier) has a copy button beside it (`Code copy`),
  and no other number has one. It shows a check mark only after a copy. A [key](docs/forms.md#a-key) is hidden at
  first. The project gives: which values, and their names. (types for the button and the mark, person for which values)
- **A list is downloaded** with "Download" in its tools or head (`download` of `Workbench`, `Page` and a `DataTable`
  with a row), on a phone too. While filters hide rows it asks for those shown or all, each with its number. The app
  makes the file. The project gives: both numbers, the file and why it failed. (types for the button and the menu,
  person for the file)
- **A group that did not load** says so in a sentence with the red mark and "Try again", without a color fill
  (`Failed`, and `failed` on `DataTable` and `DataGrid`). It never looks like an empty list, which would say that
  there is nothing. The project gives: the sentence and how to try again. (types for the look, person for using it)
- **A whole page that did not load** (`FailedPage`) and **an entry that is not there** (`MissingPage`) have a large
  mark in the center, one sentence and the way out: "Try again", or a link to the list. The mark is red for a
  failure and gray for a missing entry. The menu stays. The project gives: the sentence, how to try again and the
  way back, and the words of the link. (types for the look, person for using it)
- **Settings are saved together.** On a page of settings nothing is in force before "Save" (`Page save`). One bar at
  the bottom center collects the changes of the whole page and says how many wait. When a save fails, the bar keeps
  them and gives the reason. A page with `save` takes no `action`. The look, such as the theme, may show at once as a
  preview. Outside a page of settings a switch acts at once. The project gives: how many values differ, and why a save
  failed. (types for the bar and `action`, person for holding the changes back)
- **Leaving with unsaved changes asks first:** a link, Back or closing the tab. Cancel and
  Discard do not ask, because they say what they do. With fields in the right column, Escape and another row of the
  list ask too. Back asks only in browsers with the Navigation API (tested in Chrome only). A move that the app makes
  in its own code does not ask. So a filter, a search or an undo does not close the fields: the app keeps the entry
  open while they are open, also when its row leaves the list. The project gives: `changed` on `Form` and `EditPane`,
  and `changes` on `Page save`. None of them compiles without it. (types for the question, person for the right
  answer and for keeping the entry open)
- **Undo instead of a question**, when undo is possible. Use `ConfirmButton` only when undo is not possible, or when
  the change touches many things. Use `NoteButton` when the person must give a reason. In the right column these two
  are the `question` and the `note` of an action. The project gives: what can be undone, and from
  how many things on it asks. (person)
- **A range of dates** is chosen from ready ranges, two typed fields and a calendar in one popup (`useDateFilter`,
  in `Workbench filters`). A single date in a form looks the same (`DateField`). The project gives: today, what the
  field says while there is no date, and the ready answers of a single date. (types)
- **History** of one thing is marks on a line, newest first, with who did it (`Timeline`). Each step has its hour, however old. The project gives: the
  entries in this order, who did each when it is known, and whether it was good or bad: `tone` is required. (types
  for the look and for the answer, person for the order and the right answer)
- **Sign-in** asks for the password, with the passkey below it when the panel has one (`SignIn`). A one-time code
  is a second step (`code`): six boxes over one field, "Send a new code" below them and another way to sign in under
  the button. Six digits do not send by themselves. The library writes the errors, so that an app cannot reveal who
  has an account. After signing in, the app returns to the address that the person came from. The project gives:
  an e-mail or a user name (`login`), whether it was refused or the server did not answer, the passkey, the way back,
  and for a code where it went, how to send a new one and the other way in. (types for the order and the errors, person for the way back)
- **Loading** shows a gray sketch of the layout: `rows={undefined}` in a table, `Loading` elsewhere. (types)
- An **empty list** is one of three kinds, each with an icon in the center and one sentence. **Nothing yet** has the
  first step as a button, when there is one. **Nothing matches** a filter or a search: the library says so and offers
  "Clear filters", which also empties the search. **All done** is a calm sentence with nothing to press (`done`). The
  project gives: the sentences of the first and the last kind, which of the two it is, and the first step. For a list
  outside a `Workbench` and without a row, also `onClearFilters` while a filter hides rows. (types for the look and for
  no button on "all done", person for the kind)
- **On a phone** the main button stands next to the title. It goes under the title only when it does not
  fit. After a `state` sentence, it is always under the sentence. (types)
- **A dense list on a phone** has two lines for each entry: the name and one value, and the rest in gray below. The
  first column is the name unless another one says so. A phone list has no header, so "Select all" is in the bar of
  selected rows, from the first tick. It selects the rows in the list as filtered now, and leaves the bar when all
  are selected. The project gives: `phone` on a column of `DataGrid`: `'name'`, `'end'` for the value beside the name,
  or `'hide'`. (types)
- **Filters on a phone:** the search stays in view. A "Filters" button opens a sheet from the bottom with the `tools`,
  the filters and the order. The button says how many values are chosen, as in "Filters: 2". The list has no pills. The
  add button is only its icon, and so is "Download" beside a search. `Workbench` and `DataTable` do this from their
  props. A table without filters has no sheet. (types)
- **A queue does not move under your hand.** New entries wait behind a button (`Workbench fresh`). On a phone it lies at
  the bottom center. The project gives: the new entries, and `yields` for each column that the details repeat. (person)
- **Sorting:** each column that can sort has a faint double arrow. The current one has a single arrow and the accent
  color, and a press turns it. The first press puts the largest number or the letter A on top. This holds for `DataGrid`
  and `DataTable`, and all rows are put in order, also those not drawn yet. `useSorted` gives the app the order on
  screen, for example for the next entry. The project gives: `sort` for each column that people compare, with a number
  for a rank or a time, and the first order. A narrow list has no headers to press. There a `DataGrid` on a phone has
  the order and the direction in the sheet of filters, and a `DataTable` has one choice above it, or both in the sheet
  of its filters. (types for the look, person for `sort`)
- **A long list** draws its rows in portions while the person scrolls, without a press (`DataGrid`, `DataTable`). It
  says how many rows are drawn and how many there are, under the last drawn row. Sorting, search, filters and "Select
  all" work on all rows. The keyboard can skip the list, and the next rows come before the focus reaches the end. The
  app holds all rows: a list that a server gives in parts is not covered. The project gives: the total beside the title
  (`Workbench count`), and it puts little or nothing after a long table. (types for the drawing, person for `count`)
- **The address** holds the filters, the order, the search and the open entry of a list, so that a reload, Back and a
  copied link show the same. It holds only what differs from the first view, under short names. Typing and filtering
  change the current step of the history. Opening an entry adds a step, so that Back closes it. A new path is a new
  screen: top, focus on the title, and Back returns to the place (test). A secret never goes into the address. A value
  that is not among the options is left out. The project gives: `address` on `useFilter`, `useDateFilter` and
  `useSorted`, `useAddress` for the search, `useOpenEntry` for the open entry, and what is secret. (person)
- **A filter with several values** shows each chosen value as a pill after the filters, with its own remove button, and
  "Clear" at the end. Nothing chosen means everything. The filter in use is darker and its name is bold. `filters` of a
  `Workbench` or a `DataTable` draw the pills, so a filter cannot work unseen. A range of dates shows in its own field
  and gets no pill. A phone has no pills on the list, only the number on "Filters". (types)
- **Actions on selected rows** are in a bar at the bottom center, over the list. The list does not move, and its last
  row scrolls clear of the bar. Boxes at the bottom stack in one order. The bar for selected rows or for saving is the
  lowest. The lost connection is above it, then on a phone the button for new entries. A message with "Undo" is on top. Use `Workbench selection`, not buttons
  between the tools. (types for the place, person for the use)
- **Menu:** up to 5 main items. The rest go in named groups. On a phone the menu is a bar at the bottom that never
  scrolls and has at most five places. A panel with an account always has "More" there, as one of the five, so a
  menu of up to four entries, those of the groups counted, stands in the bar whole beside it. Without an account a
  menu of up to five does, and has no "More". A longer menu has its first four main items in the bar and then
  "More". "More" opens a sheet from the bottom with the fifth main item, the groups under their names and last the
  account. Escape, a press beside the sheet or a choice closes it. If the choice leads to a new screen, that screen
  takes the focus. Otherwise "More" gets it back. On a screen from
  the sheet, "More" is marked as current, and so is the entry in the sheet. A place is at most 84 px wide, not a
  share of the window. The gaps are equal, and in a wider window the row stays in the middle. Places are equally
  wide, except that a long name takes room from short ones. At 320 px five places share 312 px, and names too long
  for that make a second row, so keep them short. The project gives: which items are the main ones, the most used
  first, and their names. (types for the bar and the sheet, person for the order and the names)
- **Columns:** up to 5 in a `DataTable`, and always an empty state. Five is our choice, nobody measured it. More goes to
  the page of the entry, or into a `DataGrid`, which has no limit. A pale line stands between
  two columns of a `DataTable` and a `DataGrid`, from the header to the last row, not on a phone. The project gives: the
  columns that help a person to decide. (types)
- **One value in a cell,** and no second line: a cell of `DataTable` and `DataGrid` is a text, a number, a time or a
  state (`{ tone, text }`, drawn as `Status`), never markup, and a column has no note. The rest goes to the page or the details
  of the entry. An empty cell is a dash. A state in which all is well stands there as gray text, so that a person
  knows that it was checked. What is the same in every row, such as one server for all, does not stand in the row. The
  project gives: the value or the state, and `''` when there is none. (types for one value and no second line, person
  for what stays out of the row)
- **A long text is cut** at the end in a table, a list on a phone, the menu and the value of a row, and a tip has the
  whole of it ([rules](docs/text.md#long-texts)). A title wraps. The project gives: the whole of each such text in the
  details of its entry, for touch. (types for no setting, test for the cut, person for the details)
- **A cell of a `DataTable` may have its own link** (`href` of the column). A press on it opens that address, and a
  press elsewhere in the row opens `rowHref`, which is also the link of the first column. The project gives: the
  address of each link. (types for the first column, test for what a press opens)

## Motion

- **Motion says something:** it answers a click or shows what changed. Nothing slides in only to look
  nicer. (person)
- **Short:** the answer to a press takes 120 ms, a change of place 220 ms. The times are in
  [`tokens.css`](https://github.com/Hax-0x0F/croft/blob/main/src/tokens.css). (types)
- Only what works now moves **without end**: the spinner in a button after you send, the ring around the robot, the
  mark of running work, the loading sketch. An error never blinks. The project gives: what works now. (person)
- **A queue closes its gaps:** after a decision the rows slide to their new places, and new rows light up for a
  moment. This applies when at most five rows leave and at most five come. A filter that changes more changes
  the list at once. (types)
- A person who **turned motion off** in the system sees none. (types)

## Text

The rules for words and the tables of how times, numbers, sizes, durations and counts are written are in
[docs/text.md](docs/text.md). The library writes them: the project gives a moment, a number and the forms of a noun.
(types for moments and forms, person for using the formats)

## WCAG 2.2 AA

The library meets most criteria by itself: [what it does for each](docs/accessibility.md). In a form the project gives
`autoComplete` on each `TextField` about the person, so that the browser can fill it in. (person)

An automated check finds only a part of the problems. The accessibility test is at [`/a11y.html`](https://github.com/Hax-0x0F/croft/blob/main/a11y.html), and
[`scripts/check.sh`](https://github.com/Hax-0x0F/croft/blob/main/scripts/check.sh) runs it. Before you call a screen done, a person checks:

1. the whole task with the keyboard only, with visible focus
2. the main task with VoiceOver
3. page zoom to 200 % and 400 %
4. whether the words alone, without colors, say what is broken

## How a rule gets in, changes and leaves

Anyone can propose a rule. The owner of Croft accepts it, and an agent never does. A new rule needs three times yes:

1. **Do at least two different kinds of panel have the problem?** If only one has it, the project decides. Croft
   makes no rules for one trade ([roadmap](https://github.com/Hax-0x0F/croft/blob/main/docs/roadmap.md)).
2. **Would two sensible people do it differently?** If not, nobody needs the rule.
3. **Can someone check that it was broken?** If not, write it again until someone can.

[ADR 0001](https://github.com/Hax-0x0F/croft/blob/main/docs/adr/0001-a-library-that-holds-the-rules.md) says who holds an accepted rule. Looks are chosen
[from pictures](https://github.com/Hax-0x0F/croft/blob/main/docs/adr/0002-the-look-is-chosen-with-pictures.md).

**To change a rule,** answer the three questions again and get the owner's yes. The commit message says what an app
must change, or that no app has to change.

**To withdraw a rule,** show that one of the answers is now no, or that the rule did harm in a real panel. When the
owner agrees, one commit deletes the rule with its types and tests, and its message says why. An ADR behind the rule
stays and gets a new status ([AGENTS.md](https://github.com/Hax-0x0F/croft/blob/main/AGENTS.md#where-knowledge-lives)).

## Where the rules come from

- Decisions: [docs/adr/](https://github.com/Hax-0x0F/croft/tree/main/docs/adr/).
- Structure and behavior: [how to build a HIG](https://github.com/Hax-0x0F/croft/blob/main/docs/research/building-a-hig.md).
- Text: [research on interface text](https://github.com/Hax-0x0F/croft/blob/main/docs/research/interface-text.md).
- Look and behavior: [docs/questions/](https://github.com/Hax-0x0F/croft/tree/main/docs/questions/), twelve rounds of picture questions and live samples,
  2026-12-22 to 2026-12-24.
- **Unverified:** whether 8 columns are faster than 5, and details beside the list faster than details on their own.
  The timed trials at [`/tasks.html#/trials`](https://hax-0x0f.github.io/croft/tasks.html#/trials) measure both.
