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
| Button that cannot be used | the same shape, faded |
| Button that destroys or overwrites | red border and red words on the same light grey |
| Filters above a list | grey without a border, lighter than a button. In a form the same choice is a white field |
| Current menu item | white pill on a light tint of the accent, full-contrast letters |
| Sidebar | folds to icons, by hand or in a medium-wide window |
| Top right corner | icons for notices and help, no bar |
| Account | bottom of the sidebar, on a phone in the top right corner |
| Notices | collected from the whole panel, in a floating list that opens from the bell |
| Explanations | only in the help column, screens keep short full names |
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
| Editing a few values | in the right column, while the page or list stays in view |
| Long work | a ring around the bell and the progress at the top of its list, on every screen, with "Stop" |
| A range of dates | ready ranges, two typed fields and a calendar in one popup. A single date in a form looks the same |
| Large chart | bars with an axis, as before |
| History of one thing | marks on a line, newest first, with who did it |
| Dense list on a phone | two lines: the name and one value, the rest in grey below |
| Filters on a phone | the search stays, "Filters: 2" opens a sheet from the bottom, the add button is only its icon |
| Sign-in, look | the accent on the left, with the name and room for a picture of what the panel is about |
| Sign-in, order | the password, and below it the passkey |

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
screen. Only the menu moves.

The coordinator chose these, not the owner:

- A link, Back or closing the tab asks before unsaved changes are lost. Cancel and Discard do not ask. Back asks
  only in browsers with the Navigation API, and was tested in Chrome only.
- The library writes the sign-in errors, so that an app cannot reveal who has an account.
- On a phone, new entries wait behind a button at the bottom centre. At the top it covered the first entry.
- A range of dates shows in the filter itself and gets no pill.
- A phone list has no header, so "Select all" is in the bar of selected rows. It selects the rows as filtered now.

## Consequences

- One round of questions costs screenshots and a page, so it is for choices that words cannot settle.
- Pages, queues and maps share one ground without bars. Only the right column has a line. The map had no box of its own at first. In round 4
  the owner chose the white box instead.
- Several things belong at the bottom centre. The bar for selected rows or for saving is the lowest, the lost
  connection lies above it, then on a phone the button for new entries, and the confirmation on top.
- The row for the tools costs one list row: 15 instead of 16 at 1280 x 800. The pills fit in it, so the list seldom moves.
