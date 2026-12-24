# 0002: The look is chosen with pictures and confirmed on real screens

- Status: accepted
- Date: 2026-12-22

## Context

Words such as "pill" or "calm" meant different things to the owner and to the agent. A choice from a small
picture was also wrong once: a red notice bar looked fine in the picture and was tiring in the panel.

## Decision

Questions about the look show one screen area in two to four real versions, with "none of these" and a note.
The answer is then checked on a real screen. The pages are in [docs/questions](../questions/).

| Topic | Decision |
|---|---|
| Groups | white boxes with a light shadow, name above |
| Choice of a few options | joined fields, the chosen one in the accent |
| Usual button | light border on a light grey fill, so that it never looks like a field |
| Size of buttons and fields | 32 px high, buttons with 14 px letters of weight 500 and 12 px at the sides. On touch 44 px |
| Button that cannot be used | the same shape, faded. On hover, focus or tap a tip says why, and who can do it |
| Button that destroys or overwrites | red border and red words on the same light grey |
| Filters above a list | grey without a border, lighter than a button. In a form the same choice is a white field |
| Current menu item | white pill on a light tint of the accent, full-contrast letters |
| Phone menu | a bar of at most five places that never scrolls. With more entries, or with an account, the last place is "More", which opens a sheet from the bottom with the rest |
| Sidebar | folds to icons, by hand or in a medium-wide window |
| Top right corner | icons for notices and help, no bar |
| Account | bottom of the sidebar, on a phone the last group of "More" in the menu |
| Notices | collected from the whole panel, in a floating list that opens from the bell |
| Explanations | one short sentence about one thing is a tip on that thing. Longer text, or text about the whole screen, is in the help column. Errors and data for a decision stay on the screen |
| Corners | 7 px for controls |
| State | a filled label under one word, a coloured mark beside a sentence, grey text for what is fine |
| Overview | opens with a sentence about what matters most now, which is the worst problem in a panel that watches something, then three numbers with charts, then the lists |
| Numbers | the number first, a chart only where it adds something |
| Icons | beside a name, in the accent colour |
| Loading and empty | a grey outline of the layout, an icon in the centre |
| Forms | names above fields |
| Confirmation | bottom centre, stays until closed |
| Phone | main button beside the title |
| Map rooms | pastel |
| Font | system, fixed width for addresses, numbers and versions |
| Ground | cool grey, slightly green in the dark theme |
| Map | lies in a white box, like the list of a queue |
| Right column | for details and beside a map: a white panel, full height to the window edge, with a line on its left and lines between its parts |
| Buttons in the details | one row at the bottom, the less used ones in a "More" menu |
| Width of a page | set by the screen type: queue and map take the whole window, pages with data use two columns, settings and forms stay narrow and centred |
| Severity in a long list | a filled label on every row |
| Density of a queue | loose: rows of 42 px, so 16 alerts on a 1280 x 800 laptop |
| Sorting | arrows on every column that sorts, the current one in the accent |
| Several values in a filter | a pill for each under the filters, each with its own close button |
| Comments | the field is open under them at once, without a button that opens it. It starts with one line, grows with the text and then scrolls |
| Actions on selected rows | a bar at the bottom centre, over the list, which does not move |
| Lost connection | one bar at the bottom centre, the same on every screen, with the time of the data and "Connect now". The app switches off what cannot be sent |
| A group that did not load | a sentence with the red mark and "Try again", without a colour fill. It never looks like an empty list |
| Saving settings | nothing is in force before "Save". One bar at the bottom collects the changes of the whole page |
| Editing a few values | in the right column, while the page or list stays in view. "Save" sends only the changed fields |
| Long work | a turning mark beside the bell, there only while something runs. It opens its own list with the progress and "Stop" |
| A range of dates | ready ranges, two typed fields and a calendar in one popup. A single date in a form looks the same |
| Large chart | bars with an axis, as before |
| History of one thing | marks on a line, newest first, with who did it |
| Dense list on a phone | two lines: the name and one value, the rest in grey below |
| Filters on a phone | the search stays, "Filters: 2" opens a sheet from the bottom, the add button is only its icon |
| Sign-in, look | the accent on the left, with the name and room for a picture of what the panel is about |
| Sign-in, order | the password, and below it the passkey |
| One-time code | six boxes, "Send a new code" below them, another way to sign in under the button |
| A page that failed, a missing entry | a large mark in the centre, one sentence and the way out |
| Search in the whole panel | a magnifier in the top right corner, also Ctrl K. Results in a list below it, under a heading for each kind |
| An entry with many groups | one long page with a list of its groups at the side, which shows where you are. On a phone the list is a button at the top |
| First run | one sentence and one button, like the usual start screen |
| A list with thousands of rows | more rows load while scrolling. The total is always shown, and sorting covers all rows |
| Sorting an ordinary table | by its headers, like the dense list. On a phone the order is a choice above the table |
| Time | minutes up to an hour ago, then "today, 14:05", "yesterday, 14:05", then the date. The full time on hover, focus or tap. The zone only when it is not the person's own |
| Numbers | Polish comma, a space for thousands from 10 000, sizes with one decimal place at most, always a unit |
| Address | holds filters, sorting, search and the open entry |
| Empty lists | three kinds: nothing yet with the first step, nothing matches with "Clear filters", all done with a calm sentence |

After seeing real screens, the owner moved the account from the top right corner to the bottom of the sidebar. This
reverses the answer from round 3. The owner also found the filters and the corner icons mismatched in one line. The
tools of a list or a map now have their own row under the title, which is the agent's reading of that remark. The owner has not
confirmed the row yet.

Corrections after the owner saw real screens: no colour fill under a sentence, no two different kinds of control
side by side, icons and motion against a sterile look.

In round 5 the owner reversed the notices column from round 3: notices are the result of a press on the bell, not a
sidebar.

On the finished start screen the owner found the chart strange and the row of numbers uneven. Each number now has a box
of its own, in line with the columns below, with thin bars and with every chart on the right.

On the first real screens with comments the owner found a button that opens a dialog strange, so the field is always
open. In the column beside the map a value now stands at the end of the line of its choice, not in a line of its own,
because half of the column was empty.

Round 7 asked about behaviour as much as looks, with live samples from the library. About the accent side of the
sign-in screen the owner noted: "one can always put something about the product there". So it has room for a
picture. A phone shows only a strip with the name, and in the dark theme the side is a tint of the accent. A
message about a group lost its colour fill together with the failed group, which follows the earlier correction:
no colour fill under a sentence.

On real screens the same day the owner found the items of the phone menu too wide. An item is now at most 84 px,
not a share of the window. The items also stood off centre, so the row now has equal gaps and stays in the middle
of a wide window.

The ring around the bell passed under the number of notices. A ring that stopped short of the number was tried and
rejected. It is now a full circle around both the bell and the number.

The owner found the division between the columns of a list unclear. The header of the list now has short lines
between columns.

After round 7 the owner decided that there is one main button at a time. While fields are open in the right column,
their "Save" has the accent, and the main button of the page or of the details turns grey and still works.
The owner also decided that a phone menu that scrolls shows its current item, on load and after each change of
screen. Only the menu moves. The bar that never scrolls replaced this, see below.

Round 8 replaced the ring around the bell, which looked off centre because the number pulls the bell to one side.
For a button that cannot be used the owner took none of the versions. They wanted the faded button as it is, with a tip
that says why it is not available and who can use it. The same day they said that many hints can move to the help
column or to a tip on the thing itself. Before that, explanations were only in the help column. The coordinator
proposed the split in the table and the owner agreed.

The mark, the magnifier, the bell and help were then tried together in a picture. On a phone the account joins them.
All five fit in one row at 390 px.

"Save" in the right column sends only the changed fields, so that it does not undo what somebody else changed in the
meantime. The owner found this question unclear on the page and agreed after an example in the chat. Two people who
change the same field are a separate matter, and it is not settled.

Later that day the owner saw eleven choices that agents had made while they built round 8, or that were agreed only
in words. They do not want to accept what they have not seen. They kept six as built or proposed:

- A dotted line marks a name or a value with a tip.
- The end of a long list says how many rows are drawn, out of how many.
- The order of a table on a phone is named by column and direction.
- Back closes the open entry and also undoes the filters that were changed after it was opened.
- "Sign in another way" leads back to the password and the passkey. There is no backup code.
- A list on Start has at most five rows.

They changed five:

- The mark of running work has no empty place while nothing runs. The magnifier moves when work starts and ends.
- On a phone the main button is always under the opening sentence, with or without a mark.
- On a narrow phone the title stays beside the buttons of the corner, not below them.
- A cell of a table has only its value. A gray line below it was proposed and rejected.
- An entry of the menu that searches one kind of data has its own name and icon, not a second magnifier.

The same night the owner saw the tables that hold this, and kept them as built:

- "Show all (46)" under five rows on Start is a button, not a link in the text.
- An empty cell has a dash. A blank one was the coordinator's pick, and the owner did not take it.
- A state in which all is well stays in the table as gray text. The HIG had also said that it does not stand in the
  row, and that sentence is gone.
- A second link in a row has the accent and a line under it. On a phone it is 44 px high, so its line is taller than
  the others.

The coordinator chose these, not the owner:

- A link, Back or closing the tab asks before unsaved changes are lost. Cancel and Discard do not ask. Back asks
  only in browsers with the Navigation API, and was tested in Chrome only.
- The library writes the sign-in errors, so that an app cannot reveal who has an account.
- On a phone, new entries wait behind a button at the bottom centre. At the top it covered the first entry.
- A range of dates shows in the filter itself and gets no pill.
- A tip also opens on focus and on tap, because a phone has no hover and a keyboard has no pointer.
- A phone list has no header, so "Select all" is in the bar of selected rows. It selects the rows as filtered now.

On a real phone the owner then found that the bottom bar could be pushed to the right, which mobile apps do not
do. The entries of the groups stood in the same row as the main ones, so at 390 px a bar of 378 px held rows of 504
to 840 px in three of the four demos. This replaces the decision that a phone menu that scrolls shows its current
item. The bar does not scroll, so there is nothing to bring into view, and that code and its check are gone. The bar
now has at most five places, and "More" opens a sheet with the rest, like the sheet of filters.

On a phone the account also left the top right corner for that sheet, where it is the last group: with five buttons
in the corner a title broke inside a word. A panel with an account therefore always has "More", which is one of the
five places.

The owner decided that the bar does not scroll. The coordinator chose the shape: four places and "More", and a sheet
under the names of the groups. The owner saw the pictures on 2026-12-22 and chose the list and this place of the
account.

Round 9, about twelve situations, has [its own record](0005-twelve-situations.md).
So has [round 10](0006-nine-answers-about-forms.md), about forms.
So has [round 12](0008-twelve-answers-about-columns-keys-and-words.md), about columns, keys, comments and words.

On 2026-12-24 the owner chose between two pictures of each, for the way that [times are written](../text.md#times):

- Each step of a history has its hour, also when it is older than yesterday. With the date alone, all steps of one day
  read the same.
- A time in a list has no dotted line and no tip. The list is calmer, and the Tab key does not stop at every time. Known
  cost: the hour of an older row is not in the list, only behind the row.

## Consequences

- One round of questions costs screenshots and a page, so it is for choices that words cannot settle.
- Pages, queues and maps share one ground without bars. Only the right column has a line. The map had no box of its own at first. In round 4
  the owner chose the white box instead.
- Several things belong at the bottom centre. The bar for selected rows or for saving is the lowest, the lost
  connection lies above it, then on a phone the button for new entries, and the confirmation on top.
- The row for the tools costs one list row: 15 instead of 16 at 1280 x 800. The pills fit in it, so the list seldom moves.
