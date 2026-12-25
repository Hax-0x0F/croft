# Lists

Rules for the lists of a panel, a `DataTable` and a `DataGrid`: their columns, the widths of those, their order, their
filters, their length and their selected rows. They are part of the [HIG](../HIG.md), and each says who holds it in the same way: **types**,
**test** or **person**. The library draws and runs all of it. The project gives the columns, the entries, the first
order, and for a `DataGrid` a `label` that names the list.

## Columns

- **Columns:** up to 5 in a `DataTable`, and always an empty state. Five is our choice, nobody measured it. More goes to
  the page of the entry, or into a `DataGrid`, which has no limit. A pale line stands between two columns of a
  `DataTable` and a `DataGrid`, from the header to the last row, not on a phone. The project gives: the columns that
  help a person to decide. (types)
- **One value in a cell,** and no second line: a cell of `DataTable` and `DataGrid` is a text, a number, a time or a
  state (`{ tone, text }`, drawn as `Status`), never markup, and a column has no note. The rest goes to the page or the
  details of the entry. An empty cell is a dash. A state in which all is well stands there as gray text, so that a
  person knows that it was checked. What is the same in every row, such as one server for all, does not stand in the
  row. The project gives: the value or the state, and `''` when there is none. (types for one value and no second line,
  person for what stays out of the row)
- **A cell of a `DataTable` may have its own link** (`href` of the column). A press on it opens that address, and a
  press elsewhere in the row opens `rowHref`, which is also the link of the first column. The project gives: the
  address of each link. (types for the first column, test for what a press opens)
- **A dense list on a phone** has two lines for each entry: the name and one value, and the rest in gray below. The
  first column is the name unless another one says so. A phone list has no header, so "Select all" is in the bar of
  [selected rows](#selected-rows), from the first tick. The project gives: `phone` on a column of `DataGrid`: `'name'`,
  `'end'` for the value beside the name, or `'hide'`. (types)

## The width of a column

A person makes a column of a `DataGrid` wider or narrower, and this browser remembers it. A `DataTable` has no widths,
and neither has a phone, which has no columns.

- **The line between two names in the header is the handle.** With the pointer in the header all handles get darker,
  and the one under it has the accent. A drag changes the width, and Escape takes the drag back. The last column has no
  handle: the one before it changes it. (test)
- **The list always fits.** To grow, a column takes from those after its edge and then from those before it. To shrink,
  it gives the room to those after it. (test)
- **Without dragging** (WCAG 2.5.7): one press on the handle opens a menu with "Wider", "Narrower", "Fit to the text"
  and "All as at the start". Two quick presses, such as a double click, fit the column to its text. (test)
- **With the keyboard** the handle is a stop. The left and right arrows change the width by 24 px, and Enter opens the
  menu. A screen reader has the name of the column and its width. The handle is 24 px wide. (test)
- **The least width is the library's.** A column with a number, a time or a state is at least as wide as its widest
  one. The library cuts a text at 84 px at the narrowest, and at 150 px in the column that takes what is left. The name
  of a column stays whole. No column disappears. A state of more than 40 characters keeps the cut of every list. (test)
- **In a list too narrow for that,** texts and names of columns get as narrow as 64 px. An example is the tasks demo
  beside help in a window of 1200 px. When even that does not fit, the list scrolls sideways. (test)
- **The starting width** of a column is its `width`, in pixels, when the project gives one. One column takes what the
  others leave. It is the column with `fill`, or else the first one without a `width`. (types for no `width` with
  `fill`, test)
- **Until a person changes a width** or the project gives one, the browser shares the room by the texts, and a list
  that is too narrow scrolls sideways. (person)
- **Memory:** the browser keeps the width of each column by its header, under the name of the app (`Shell name`) and
  the `label` of the list. "All as at the start" forgets it. A column that leaves while the details are open (`yields`)
  comes back with its width. (test)
- **A new version of the app:** a new column starts as it does without a memory. The list ignores the width of a column
  that is gone or has a new header. (test)
- **A browser that refuses storage** keeps the widths while the list is on the screen, and nothing fails. (test for the
  memory, person for the screen)

The project gives: a `label` that stays the same for one list and differs between lists, and `width` where it knows a
good start. (person)

Limits:

- Two lists of one app with the same `label` share the widths of columns with the same header.
- A `label` that holds a name or a number, or changes with the language, starts anew each time it changes.
- A touch screen shows a handle only after a touch.
- A redraw of a list costs more with widths, and the start and the end of a drag each redraw it. With 650 rows drawn
  on the dev server, that took about 0.5 s. Ticking a row of the same list without widths took about 0.6 s.
- Checked with a mouse and a keyboard in the Chromium, Firefox and WebKit of Playwright. Touch was checked only in the
  emulation of Chromium. Nobody checked a touch pad, a touch screen or a screen reader.

## Sorting

- **Sorting:** each column that can sort has a faint double arrow. The current one has a single arrow and the accent
  color, and a press turns it. The first press puts the largest number or the letter A on top. This holds for `DataGrid`
  and `DataTable`, and all rows are put in order, also those not drawn yet. `useSorted` gives the app the order on
  screen, for example for the next entry. The project gives: `sort` for each column that people compare, with a number
  for a rank or a time, and the first order. A narrow list has no headers to press. There a `DataGrid` on a phone has
  the order and the direction in the sheet of filters, and a `DataTable` has one choice above it, or both in the sheet
  of its filters. (types for the look, person for `sort`)

## Filters

- **Filters above a list or a map** are gray without an edge. They are quieter than a button, because they matter less.
  `Select` looks like this in the `tools` of a `Workbench` or a `MapScreen`, and like a white field in a form, a row
  or the sheet of filters on a phone. The place decides, and there is no setting for it. The search field stays
  white. (types)
- **A filter with several values** shows each chosen value as a pill after the filters, with its own remove button, and
  "Clear" at the end. Nothing chosen means everything. The filter in use is darker and its name is bold. `filters` of a
  `Workbench` or a `DataTable` draw the pills, so a filter cannot work unseen. A range of dates shows in its own field
  and gets no pill. A phone has no pills on the list, only the number on "Filters". (types)
- **Filters on a phone:** the search stays in view. A "Filters" button opens a sheet from the bottom with the `tools`,
  the filters and the order. The button says how many values are chosen, as in "Filters: 2". The list has no pills. The
  add button is only its icon, and so is "Download" beside a search. `Workbench` and `DataTable` do this from their
  props. A table without filters has no sheet. (types)

## Long lists

- **A long list** draws its rows in portions while the person scrolls, without a press (`DataGrid`, `DataTable`). It
  says how many rows are drawn and how many there are, under the last drawn row. Where the app holds all rows, sorting,
  search, filters and "Select all" work on all of them. The keyboard can skip the list, and the next rows come before
  the focus reaches the end. The project gives: the total beside the title (`Workbench count`), and it puts little or
  nothing after a long table. (types for the drawing, person for `count`)

## A list in parts

A list that the server gives in parts comes from `useParts`. The app gives it a `load` function that asks the server for
one part. The hook keeps the rows that came, and the list asks for the next part while the person scrolls and before the
keyboard reaches the end.

```tsx
const [sort, setSort] = useState<Sort>({ by: 'Number', down: true })
const orders = useParts({
  view: { query, sort },
  // `signal` aborts the request for a view that the person has left.
  load: (view, next, signal) => fetchOrders(view, next, signal), // answers { rows, next?, total?, cut? }
  failed: 'Could not load the orders',
})
<Workbench title="Orders" count={orders.count} search={search} selection={{ of: orders, actions }}>
  <DataGrid label="Orders" columns={columns} parts={orders} rowKey={(o) => o.id} checkable
    sort={sort} onSort={setSort} onSelect={open} empty="No orders" />
</Workbench>
```

- **The view** names all that the answer depends on: the search, the filters and the order. A new view starts from its
  first part. The hook drops the answer and the failure of an old view, however late they come, so the app has nothing
  to check. (types for the form of `view`, test for the late answer, person for what `view` names)
- **The server sorts, searches and filters.** A column has `sort` only when the server can sort by it, and a column
  without it has no arrow. The app holds the order itself: `useSorted` would put only the rows that came in order. With
  `address`, `useSorted(undefined, columns, first, { address })` gives the order and keeps it in the address. (types for
  no `useSorted` rows with `parts`, person for `sort`)
- **While a part comes,** gray rows stand where it will be. A part that fails says so there, with "Try again", and the
  rows that came stay. A first part that fails stands in place of the list, with the sentence of `failed`. (test)
- **The number** is "100+" while nobody knows it: beside the title of a `Workbench` (`count`), and above the rows of a
  `DataTable`. It is exact when the server gives `total` and after the last part. (test)
- **A list that the server cuts** at a limit answers `cut: true`. It says at its end how many rows it has and asks to
  narrow it. (test)
- **After an action** the app changes rows that came with `change`, or asks for the view again with `reload`, which starts
  from the first part. A `reload` keeps the selection, also of rows that have not come again, so that failed rows can stay
  selected. In every other case the app empties it with `pick`. (person)

The project gives: `next` only when more rows are there, and a `next` that stays right when rows go, such as one that
names the last row and does not count rows. The hook does not look for a row that two parts both hold.

Limits: the widths of columns that nobody has set may move when a part comes. No screen reader was tried.

## Selected rows

`DataGrid` draws the checkboxes, and `Workbench selection` the bar with the actions.

- **A selection holds only rows that the list shows.** A row that leaves the list, as under a search or a filter, leaves
  the selection, and clearing the filter does not select it again. In a list in parts a new search, filter or order
  empties the selection. Nobody then acts on a row that they do not see. (test)
- **"Select all" takes the rows that have come.** In a list in parts the bar then says "first 100 of 268" and offers
  "Select all 268". Without a number from the server it says "first 100" and offers "Select the rest too". (test)
- **All that match** is not a set of keys: `parts.picked` is `{ all: false, keys }` or `{ all: true, except }`, and each
  action handles both. For all that match, the app sends the view and `except` to the server. (types)
- **When an action fails for some rows,** the app leaves those selected and no others, and gives `failures` of
  `selection`: a sentence for the bar, a title, the rows with the reason of each and `onRetry`. A dialog lists them, and
  "Show reasons" in the bar opens it again, in place of the actions. A change of the selection, the search or a filter takes the report away.
  The app takes `failures` away while it tries again. (person for which rows stay selected, test for the report)

## In code

```tsx
const columns: readonly GridColumn<Task>[] = [
  { header: 'Zadanie', cell: (t) => t.title, fill: true },
  { header: 'Osoba', cell: (t) => t.who, width: 170 },
  { header: 'Stan', cell: (t) => ({ tone: 'off', text: t.state }) }, // a state is never cut, a plain text is
]
<DataGrid label="Zadania" columns={columns} rows={tasks} rowKey={(t) => t.id} onSelect={open} empty="Nie ma zadań" />
```
