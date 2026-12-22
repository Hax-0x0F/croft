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

Of the look, a project chooses only the logo, the accent, and whether the sidebar has a tint of the accent or the
accent itself. Only a main button has the accent as its fill, so with a green accent it is green. No other button
can be.

Below, **The project gives** names what a rule needs from you. Where the rule says so, the code does not compile
without it.

**When a rule does not fit or a part is missing,** do not work around it in the app with a component, a color or a
size of your own. Tell the owner of Croft, in an issue or in your report: the rule or the part, the screen, and what a
person cannot do without it. Until [the rule changes](#how-a-rule-gets-in-changes-and-leaves), follow it. A missing
part is added [to the library](README.md#changing-the-library), never in the app.

## Before you build a screen

Write down three things: what the person does here, what they need for it, and what you remove. Then select the screen
type. The project gives: the question that each screen answers.

| Question of the person | Screen type | Built from | Width | Example |
|---|---|---|---|---|
| What matters most now? | Start | `Page state highlights aside`, `Section` | two columns | `demo/screens.tsx`, `Overview`, and `demo/tasks/screens.tsx`, `Mine` |
| What do I have? | List | `Page`, `DataTable` | as two columns | `demo/screens.tsx`, `Devices` |
| What is known about this thing? | Details | `Page back aside`, `Section`, `Facts`, `Rows` | two columns | `demo/screens.tsx`, `DevicePage` |
| How do I add or change it? | Form | `Page back`, `Form` | narrow | `demo/vacuum/screens.tsx`, `PlanForm` |
| How must it work? | Settings | `Page`, `Section`, `Rows` | narrow | `demo/screens.tsx`, `Settings` |
| What do I do now? | Queue | `Workbench`, `DataGrid`, `Pane` | whole window | `demo/tasks/list.tsx`, `TaskList` |
| Where is it and what does it do? | Map | `MapScreen`, `MapCanvas` | whole window | `demo/vacuum/main.tsx` |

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
- **One ground.** The page, the list of a queue and the map lie on the same cool gray ground, without bars.
  The content is in white boxes. Only the right column is white itself. (types)
- **The right column** holds the details of an entry, the state beside a map, or help. It is one white panel
  from the top of the window to the bottom and to its right edge, with a line on its left. Lines divide its
  parts, not boxes. The title and the close button stay at the top, the actions at the bottom. There is never a
  second column. In a narrow window the details cover the list, and the column of a map is a sheet at the
  bottom. (types)
- The **top right corner** belongs to the whole panel: bell and help. It has no bar. When the right column is
  open, the corner stands to the left of it and covers nothing. (types)
- **The tools of a list or a map** have their own row under the title, in line with the box. They act on the
  box, and the corner acts on the whole panel, so the two never share a row. (types)
- The **account** is at the bottom of the sidebar, with name and role, or only the avatar when the sidebar is
  folded. It stays there when a long menu scrolls. A phone has no sidebar, so there it is in the corner. (types)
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
  `Select` looks like this in the tools of a `Workbench` or a `MapScreen`, and like a white field in a form or a row.
  The place decides, and there is no setting for it. The search field stays white. (types)
- **Buttons and fields are 32 px high**, with letters of 14 px and icons of 16 px. Menu items in the sidebar, the
  corner and the account are larger, because they stand alone. On a touch screen all of them are at least 44 px. Letters
  in a field are 16 px there, so that iOS does not zoom in. (types)
- A **choice of one of 2-4 options** is a row of joined fields, with the selected one in the accent color. For
  more options, use a list. (types)
- **State:** a problem in one word has a colored label, a number has only the color, and a sentence is plain text with
  a colored mark, because a whole sentence or bar on red tires the eyes. What works is gray text. `Status` selects the
  form. It treats a text of more than 14 characters as a sentence. The project gives: what is a problem, and how
  serious it is: the `tone` of a `Status`, a `MapNode` or a `MapLink`, or the `limits` of a `Meter`. None of them
  compiles without it. (types for the look and for the answer, person for the right answer)
- Only things of the same kind stand **side by side**. An action button and a list expander are two
  places. (person)
- An **icon** stands next to the name of a row, an action or a menu item. It stands alone, without a word, only
  where all people know it: search, close, expand, zoom. It always has a name for the screen reader. (person)
- The **font** is the system font. Addresses, numbers and versions have a fixed width: `Code`, and in a table `code`
  or `numeric`. Sentences and names never do. The project gives: which values are of this kind. (person)
- **Number before chart.** `Highlights` shows up to three of the most important things. It always shows a number. It
  shows a chart only when the chart says more: a part of a whole, or a change over time. A plain count stays a number.
  The project gives: which numbers matter, and when one is a problem. Each number has a box of its own, with the
  number on the left and the chart on the right, and the last box is as wide as the right column below. (types, person)
- **Color** outside labels and messages is one brand accent. Exception: rooms on a map are pastel, to tell neighbors
  apart. (test: raw colors)
- **Density** is the same in all panels: rows of a queue are 42 px, rows of settings at least 46 px, and lines
  separate them. There is no density switch. (types)

## Behavior

- **Start opens with a sentence** about what matters most now, and the button leads there. When nothing waits, the
  sentence says that too. The project gives: what matters most. In a panel that watches something it is the worst
  problem, in a task panel the next thing to do. A mark stands beside the sentence only when it is about a state:
  `Page state` asks for a `tone`, or for `false`. (types for the mark, person for the sentence)
- **Notices** from the whole panel collect in the bell in the corner, worst first. Among equally
  serious ones, the order of the project stays. The project gives: the notices, and how serious each is. They open in a
  list under the bell, over the page, and the bell stays marked. The list closes with Escape, with a click
  beside it and when you follow a notice. Each one leads to the place where you can solve it. A page shows at
  most one problem of its own, under the title. `Message` is about one group and lies in it. (types, person)
- **Help has its own place.** Explanations are only in `Shell help`, separate for each screen, never on the screen.
  Help opens in the right column, because people read it while they work. It takes the place of the details, and they
  come back when help closes or when the person opens an entry. The project gives: the explanations for each screen.
  (types, person)
- **Actions in the right column** take one row at the bottom. Two stay in view. The rest go into the "More" menu, also
  when they ask for a reason or a confirmation. When the row is too narrow, the icons go first, then the second
  button. The project gives: the actions in the order of use, to `Pane actions` or `MapScreen side`. (types for the
  row, person for the order)
- **One main button for each screen.** It has the accent as its fill. `Button` cannot be the main one. A page with a
  form gets no `action`. The project gives: the one action that matters most here. (types for `Button`, test for the
  form)
- A **command to a device** changes the button at once (sending, waiting). It changes the state only after the effect.
  Words name a missing answer. Nothing is sent again by itself. The project gives: how long to wait for an answer.
  (person)
- **Undo instead of a question**, when undo is possible. Use `ConfirmButton` only when undo is not possible, or when
  the change touches many things. Use `NoteButton` when the person must give a reason. In the right column these two
  are the `question` and the `note` of an action. The project gives: what can be undone, and from
  how many things on it asks. (person)
- **Loading** shows a gray sketch of the layout: `rows={undefined}` in a table, `Loading` elsewhere. (types)
- An **empty list** has an icon in the center, one sentence and, if there is something to do, a button. The empty
  state of `DataGrid` takes only the sentence. The project gives: the sentence and the next step. (types)
- **On a phone** the main button stands next to the title. It goes under the title only when it does not
  fit. After a `state` sentence, it is always under the sentence. (types)
- **A queue does not move under your hand.** New entries wait behind a button. The project gives: `yields` for each
  column that the details repeat. (person)
- **Sorting:** each column that can sort has a faint double arrow. The current one has a single arrow and the accent
  color, and a press turns it. The first press puts the largest number or the letter A on top. `useSorted` gives the
  app the order on screen, for example for the next entry. The project gives: `sort` for each column that people
  compare, with a number for a rank or a time, and the first order. (types for the look, person for `sort`)
- **A filter with several values** shows each chosen value as a pill after the filters, with its own remove
  button, and "Clear" at the end. Nothing chosen means everything. The filter in use is darker
  and its name is bold. `Workbench filters` draws the pills, so a filter cannot work unseen. (types)
- **Actions on selected rows** are in a bar at the bottom center, over the list. The list does not move, and its
  last row scrolls clear of the bar. A message with "Undo" lies above the bar. Use `Workbench selection`, not
  buttons between the tools. (types for the place, person for the use)
- **Menu:** up to 5 main items, because they share the bottom bar of a phone. The rest go in named groups. The project
  gives: which items are the main ones. (types)
- **Columns:** up to 5 in a `DataTable`, and always an empty state. Five is our choice, nobody measured it. More goes to
  the page of the entry, or into a `DataGrid`, which has no limit. The project gives: the columns that help a person to
  decide. (types)

## Motion

- **Motion says something:** it answers a click or shows what changed. Nothing slides in only to look
  nicer. (person)
- **Short:** the answer to a press takes 120 ms, a change of place 220 ms. The times are in
  `tokens.css`. (types)
- Only what works now moves **without end**: the spinner in a button after you send, the ring around the robot, the
  loading sketch. An error never blinks. The project gives: what works now. (person)
- **A queue closes its gaps:** after a decision the rows slide to their new places, and new rows light up for a
  moment. This applies when at most five rows leave and at most five come. A filter that changes more changes
  the list at once. (types)
- A person who **turned motion off** in the system sees none. (types)

## Text

- A name says what the thing is. Help goes into `note` or `hint`, and only when the name is not enough.
- **Order:** remove repeats, put in order, and hide only at the end. Cut explanations, not the data that a decision
  needs. The project gives: which data a decision needs. (person)
- Text does not describe the app or its functions. Before you finish, do a separate step: what can you
  remove? (person)
- No repeats: no subtitles that say the same thing, and no technical names next to usual names.
- An error says what happened and what to do. The project gives: the cause and the way out of it. A button says what
  will happen: "Delete with backups", not "OK".

## WCAG 2.2 AA

The library does these by itself:

| Criterion | How |
|---|---|
| 1.4.1 Color | a label has a word, map marks have different shapes, a selected room has an outline and a number |
| 1.4.3, 1.4.11 Contrast | `pnpm check` computes all color pairs, `defineBrand` rejects an unreadable accent |
| 1.4.10 Reflow | the layout at 390 px has no sideways page scroll, except in a dense table and a map |
| 2.2.1 Timing | a message with "Undo" stays until someone closes it or does the next thing |
| 2.4.1, 2.4.2 Navigation | "Skip to content", the tab title |
| 2.4.3 Focus order | focus on the title of a new screen, the bar for selected rows comes before the list, and a removed pill or bar passes the focus on |
| 2.4.11 Focus visible | a map element selected with the keyboard moves into view |
| 2.5.7 Dragging | a zoomed map also has arrows |
| 2.5.8 Target size | at least 24 px, on a touch screen buttons, fields and menu items are 44 px |
| 3.3.1 Errors | text next to the field, focus on the first field with an error |

An automated check finds only a part of the problems. The accessibility test is at `/a11y.html`. Before you
call a screen done, a person checks:

1. the whole task with the keyboard only, with visible focus
2. the main task with VoiceOver
3. page zoom to 200 % and 400 %
4. whether the words alone, without colors, say what is broken

## How a rule gets in, changes and leaves

Anyone can propose a rule. The owner of Croft accepts it, and an agent never does. A new rule needs three times yes:

1. **Do at least two different kinds of panel have the problem?** If only one has it, the project decides. Croft
   makes no rules for one trade ([roadmap](docs/roadmap.md)).
2. **Would two sensible people do it differently?** If not, nobody needs the rule.
3. **Can someone check that it was broken?** If not, write it again until someone can.

[ADR 0001](docs/adr/0001-a-library-that-holds-the-rules.md) says who holds an accepted rule. Looks are chosen
[from pictures](docs/adr/0002-the-look-is-chosen-with-pictures.md).

**To change a rule,** answer the three questions again and get the owner's yes. The commit message says what an app
must change, or that no app has to change.

**To withdraw a rule,** show that one of the answers is now no, or that the rule did harm in a real panel. When the
owner agrees, one commit deletes the rule with its types and tests, and its message says why. An ADR behind the rule
stays and gets a new status ([AGENTS.md](AGENTS.md#where-knowledge-lives)).

## Where the rules come from

- Decisions: [docs/adr/](docs/adr/).
- Structure and behavior: [how to build a HIG](docs/research/building-a-hig.md).
- Text: [research on interface text](docs/research/interface-text.md).
- Look: [docs/questions/](docs/questions/), six rounds of picture questions, 46 answers, 2026-12-22.
- **Unverified:** whether 8 columns are faster than 5, and details beside the list faster than details on their own.
  The timed trials at `/tasks.html#/trials` measure both.
