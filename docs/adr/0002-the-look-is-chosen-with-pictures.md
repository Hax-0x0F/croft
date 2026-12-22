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

## Consequences

- One round of questions costs screenshots and a page, so it is for choices that words cannot settle.
- Pages, queues and maps share one ground without bars. Only the right column has a line. The map had no box of its own at first. In round 4
  the owner chose the white box instead.
- The bar for selected rows and the confirmation both belong at the bottom centre, so the confirmation lies above the bar.
- The row for the tools costs one list row: 15 instead of 16 at 1280 x 800. The pills fit in it, so the list seldom moves.
