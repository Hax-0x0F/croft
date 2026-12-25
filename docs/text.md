# Text

Rules for the words of a panel, and for how it writes times, numbers and counts. They are part of the [HIG](../HIG.md), and each says
who holds it in the same way: **types**, **test** or **person**.

## Words

- A name says what the thing is. Help goes into `note`, `hint` or a tip, and only when the name is not enough.
  (person)
- **Order:** remove repeats, put in order, and hide only at the end. Cut explanations, not the data that a decision
  needs. The project gives: which data a decision needs. (person)
- Text does not describe the app or its functions. Before you finish, do a separate step: what can you
  remove? (person)
- No repeats: no subtitles that say the same thing, and no technical names next to usual names. (person)
- An error says what happened and what to do. The project gives: the cause and the way out of it. A button says what
  will happen: "Delete with backups", not "OK". (person)

## Long texts

A text that does not fit is cut at the end, in one line, and ends in "…". While it is cut, and only then, a tip has the
whole of it. The whole text stays on the page, so a screen reader reads it. A title wraps. The app has no setting for
this. (types for no setting, test for the cut)

A **long text** has more than 40 characters. In a table, a row and a field, only a long text is cut, and a shorter one
wraps as words do. (test)

| Where | What is cut |
|---|---|
| `DataTable` with room | a long text, to one line. Its column takes what the others leave, and they stay in one line |
| `DataTable` that is tight | a long text, to two lines |
| `DataTable` in a narrow place | a long text, to one line |
| `DataGrid` | a long value, at the width of about 40 letters. In the column with `fill`, in the name on a phone and in a list with [widths of its own](lists.md#the-width-of-a-column): any text, at the end of its room |
| Menu | any name, to one line. In the bar of a phone: a long name |
| `Row value`, `Select` | a long text, to one line. The name of the row keeps up to half of the row |

**The border of a tight table.** A table with a long text has room while each other column stays in one line and the
column of the long text is at least 180 px wide. When that does not fit, the table is tight: its columns stand closer,
states and words wrap, and a long text takes two lines at most. A table with two columns of long texts is tight. (test)

**How a person reads the whole text.**

- **Pointer:** on the cut text. In the menu and in a row of a table, also in a cell that a press on leads elsewhere.
- **Keyboard:** the link or the button around the text is the one stop, and it shows the tip on focus. Where nothing
  around it takes the focus, such as in a `DataTable` without `rowHref`, the cut text is a stop itself. Escape closes
  the tip alone. (test)
- **Touch:** a tap on a row, a link or a menu entry leads there. Where nothing opens, a tap on the cut text opens the
  tip. (test)

**The project gives** the whole of each such text in the details of its entry, in a title or in `Facts`, which wrap.
A touch screen has no other way to it. (person)

Limits:

- Names that differ only at the end look the same.
- In a row that opens something, the keyboard reads the other cut cells in the details, not in the list.
- The border of a long text counts characters, not width. A shorter text in a narrow column wraps over more lines.
- `Facts`, `Timeline`, `Comments`, rows of a `RowsField`, notices, search results and the lists of choices wrap.

## Times

The app gives a moment (a `Date`) and never a text, so that what a list sorts by and what a person reads cannot
differ. The library writes it, in Polish and English. (types)

| The moment | Polish | English |
|---|---|---|
| Less than a minute away, to both sides | `teraz` | `now` |
| Less than an hour ago | `5 min temu` | `5 min ago` |
| In less than an hour | `za 5 min` | `in 5 min` |
| Today | `dziś, 14:05` | `today, 14:05` |
| Yesterday | `wczoraj, 14:05` | `yesterday, 14:05` |
| Tomorrow | `jutro, 22:00` | `tomorrow, 22:00` |
| Earlier, this year | `18.12` | `18 Dec` |
| Earlier, another year | `28.10.2025` | `28 Oct 2025` |
| After tomorrow | `24.12, 08:00` | `24 Dec, 08:00` |
| Today, after `od` in the bar of a lost connection | `od 09:42` | `since 09:42` |
| Earlier, in a step of a `Timeline` | `16.12, 14:16`, `28.10.2025, 14:16` | `16 Dec, 14:16`, `28 Oct 2025, 14:16` |
| A day without an hour, `{ at, day: true }` | `dziś, jutro, 18.12` | `today, tomorrow, 18 Dec` |
| By the clock of another zone, `{ at, zone }` | `dziś, 07:00 (czas: Wielka Brytania)` | `today, 07:00 (British Time)` |
| The whole time, in the tip | `wtorek, 22 grudnia 2026, 09:55` | `Tuesday, 22 December 2026, 09:55` |

(test)

- **The tip** has the whole time on hover, focus and tap, by the person's own clock, and a dotted line under the time
  says that it is there. A time of another zone says `Twojego czasu` there. (test for the words)
- **A time in a list is text alone:** in a `DataTable` and a `DataGrid`, at every width, it has no dotted line, no tip
  and no stop for the Tab key, and a press on it does what a press on the rest of the row does. A `Row` or a link that
  opens something has no tip either. (test)
- **A zone is named only when its clock differs from the person's own** at some time of that year. (test)
- **Midnight:** minutes come first, so 23:50 is `20 min temu` at 00:10. From an hour on it goes by the day of the
  calendar, so it is `wczoraj, 23:50` also when the night of a clock change is 23 or 25 hours long. (test)
- **Minutes are whole ones, rounded down.** A time on the screen moves on by itself within 10 seconds. Only the
  time whose words change is drawn again, not the list around it. (test for the words, person for the moving)
- **One clock.** "Now" comes from `CroftProvider now`, and without it from the browser. A panel whose server has
  another clock gives the clock of the server. `teraz` for less than a minute on both sides keeps a server a little
  ahead from turning what happened into a plan. (person)
- **A sentence has no minutes.** The words of the app, such as a hint or the title of a page, are not drawn again as
  time goes by, so `useFormat().when` gives the day and the hour. Where the library takes a moment (a cell, `Facts`,
  `Row value`, `Timeline`, `Comments`, `Shell lost`), give the moment. (types for those places, person for sentences)
- **A small letter.** A time in a value stands as in the table. Where it starts a sentence or a name, the project
  gives it a capital. (person)

- **A step of a `Timeline` has its hour,** however old, so that the steps of one day can be told apart. A day without
  an hour stays without one. (test)

Limits: from the day before yesterday on, an earlier time in a list, in `Facts`, `Row value` and `Comments` shows its
date alone. In `Facts`, `Row value` and `Comments` the hour is in the tip. In a list it is lost: it is only on the page
or in the details that the row opens. A list whose rows open nothing has to show the hour in another way, such as a
column of text from `useFormat().stamp`, or the app does without it.

## Numbers, sizes, durations and counts

A number always stands with its unit, and the two never part at the end of a line. `useFormat()` writes them, or
`formats(language)` outside of a component. A number in a cell, in `Facts` or in `Row value` is written for the app.
(types for the forms of a noun, test for the rest, person for using it)

| What | Call | Polish | English |
|---|---|---|---|
| A number | `number(4812)`, `number(10240, 'm²')` | `4812`, `10 240 m²` | `4,812`, `10,240 m²` |
| A share | `percent(84)` | `84 %` | `84%` |
| A size in bytes | `size(1_130_000_000_000)` | `1,1 TB` | `1.1 TB` |
| A duration in seconds | `duration(5400)`, `duration(12.3)` | `1 godz. 30 min`, `12,3 s` | `1 h 30 min`, `12.3 s` |
| Money | `money(22.5, 'PLN')` | `22,50 zł` | `PLN 22.50` |
| A count | `count(22, FILES)` | `22 pliki` | `22 files` |

- **Sizes go by powers of 1000**, so 1 kB is 1000 bytes. The names `kB`, `MB` and `GB` mean that in the SI, disks and
  networks are sold that way, and macOS and phones count that way. Powers of 1024 have names of their own, `KiB` and
  `MiB`, which people do not know, and Windows writes them as `KB` and `MB`, so a panel for Windows files shows a
  number about 5 % (kB to MB) to 10 % (TB) larger than Explorer. A size has one decimal place at most.
- **A duration has two units at most** and is rounded to the smaller one. Only under a minute it has a decimal place.
- **A count takes the forms from the app**, for each language that the app speaks, and `Intl.PluralRules` picks one:

  ```ts
  const FILES = { pl: { one: 'plik', few: 'pliki', many: 'plików', other: 'pliku' }, en: { one: 'file', other: 'files' } }
  ```

  `plural(n, FILES)` gives the word alone, for a number that stands apart from it. The compiler wants all forms of a
  language. It does not know the language of the panel, so forms that lack it stop the screen with an error.
- **A number that is a name**, such as a port or a year, goes as text, or in a column with `code`. As a number it
  would be grouped.
- **What is not a quantity**, such as an address or a version, goes to `Code`.

## In code

Give a `Date` where the library takes a value: a cell of a table, `Facts`, `Row value`, `when` of `Timeline` and
`Comments`, `since` of `Shell lost`, `sort` of a column. The library writes it, moves it on and, outside a list, puts
the whole time in a tip.

```tsx
<DataTable columns={[{ header: 'Kiedy', cell: (c) => c.at, sort: (c) => c.at }]} />
<Facts items={[['Termin', { at: due, day: true }], ['W Nowym Jorku', { at, zone: 'America/New_York' }]]} />
const f = useFormat() // for a sentence of the app
;<TextField hint={`Następna kopia: ${f.when(next)}`} />
<CroftProvider lang="pl" now={() => serverTime()} />
```

Outside of a component, `formats('pl')` gives what `useFormat` gives.

Limits: "today" is the day of the browser's zone, or of the zone of the moment. The names of months, weekdays and zones
come from `Intl`, so they can differ a little between browsers: Chromium writes `czas: New York` where Node writes
`czas: Nowy Jork`.

## What croft-check finds

It reports a call of `toLocaleString`, `toLocaleDateString` or `toLocaleTimeString`, and an `Intl` formatter of times,
numbers or plurals. It does not find a format put together by hand, such as `toFixed` with a unit or a padded hour,
which was most of what the demos had: of their own formats it found 4 lines. It also reports `Intl` that only
computes, such as reading the clock of a zone, and `toLocaleString` of a value that Croft does not write, such as a
list of names. Excuse such a line, and say why.
