# Text

Rules for the words of a panel, and for how it writes a time. They are part of the [HIG](../HIG.md), and each says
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
| A day without an hour, `{ at, day: true }` | `dziś, jutro, 18.12` | `today, tomorrow, 18 Dec` |
| By the clock of another zone, `{ at, zone }` | `dziś, 07:00 (czas: Wielka Brytania)` | `today, 07:00 (British Time)` |
| The whole time, in the tip | `wtorek, 22 grudnia 2026, 09:55` | `Tuesday, 22 December 2026, 09:55` |

(test)

- **The tip** has the whole time on hover, focus and tap, by the person's own clock. A time of another zone says
  `Twojego czasu` there. A time in a row or a link that opens something has no tip: the page that opens has it.
  A press on a time in a table shows the tip and does not open the row. (types for where, test for the words)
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

Limits: from the day before yesterday on, an earlier time shows its date alone, so the steps of one `Timeline` of
such a day all read the same, and the hours are in the tips. Each time with a tip is one more stop for the Tab key in
a list.
