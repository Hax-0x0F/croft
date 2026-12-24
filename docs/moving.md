# Moving a panel to Croft

For an agent or a person who moves a panel that exists. Do not copy its screens one to one. An old screen holds
decisions that Croft makes in another way, and a copy of it answers two questions and works around the library. Write
a plan first, show it to the owner of the panel, and then move.

## 1. List the screens

Give each screen of today one line or more: a screen that answers two questions becomes two lines. Take the question
and the type from the [table of screen types](../HIG.md#before-you-build-a-screen), and the parts from the types of the
library. Then say what is missing, and what that does to the person:

- **blocks:** the person cannot do their task on the new screen.
- **worse:** they can, with more work or with less on the screen than today.
- **cosmetic:** they lose nothing that they need.

A panel that lends out tools could give this list. Its gaps only show how to write one: what your version lacks, you
read from its types.

| Screen today | Question | Type | Parts | Missing | Effect |
|---|---|---|---|---|---|
| Home | What matters most now? | Start | `Page state`, `Section`, `DataTable` | nothing | |
| Home, the returns to check | What do I do now? | Queue | `Workbench`, `DataGrid`, `Pane` | nothing | |
| Tools | What do I have? | List | `Page`, `DataTable` | columns that the person makes wider | cosmetic |
| One tool | What is known about this thing? | Details | `Page back aside`, `Section`, `Facts` | a drawing of its parts | worse |
| Booking calendar | Where is there room? | none fits | none | a week by hours | blocks |

Below the table, sort the missing parts by the number of screens that each one unblocks, and report them in that order.
A screen with no type in the table is a gap too.

A later version of the library can close a gap or ask for more work: [what changed](changes.md).

## 2. Remove before you move

**What the screens show.** Some of these are typical:

- A start page with two tables, five lines in each cell and the parts of a score in every row. The work to go through
  becomes its own Queue. Start keeps the worst five, and the rest goes into the details and into tips.
- A list of ten columns. It gets readable when two columns of state become one, when technical addresses go to the
  details and when what works is plain gray text.
- Banners that stand on every screen. They are notices of the whole panel, so they belong under the bell
  (`Shell notices`).

The HIG has the rule behind each one, under [Look](../HIG.md#look) and [Behavior](../HIG.md#behavior).

**What the app wrote by itself.** The library does these, so delete the app's own code for them:

| Delete | In its place |
|---|---|
| Relative times, sizes and dates of its own | a moment or a number where the library takes a value, `useFormat()` in a sentence |
| `title` as a tip | `tip` on a row, or `Tip` |
| Its own dialogs | `ConfirmButton` or `NoteButton` for a question, `EditPane` or a page for a form |
| Guards against a second press | `busy` |
| Its own components and stylesheets | parts of the library. `croft-check` reports what is left |

## 3. Move in this order

1. The frame and the sign-in.
2. Simple lists.
3. Forms.
4. The queue and the maps.

**Two looks side by side are fine for a while. Two looks on one screen are not.** So a screen moves whole: it is old,
in the old frame, or new, in the new one, and the menus of both lead to each other. Do not load the old stylesheets
where a new screen is drawn. The stylesheet of Croft is in a CSS layer, so an old rule outside of a layer wins over it,
also inside the parts of the library. Croft also sets the page itself, such as `body` and links, on whatever screen it
is loaded. A page of its own for the new screens, with its own entry file, keeps the two apart.

Keep the new screens in one folder, and run `croft-check` on that folder in CI from the first screen.

## A part that Croft lacks

Report it, as [the HIG says](../HIG.md#what-croft-decides-and-what-a-project-decides). Do not build it in the app. A
screen that the part blocks stays old until the part is there. For a screen that gets worse, the owner of the panel
decides whether to move it now.

Croft may leave a thing to the app for good, such as a drawing of the front of a device: it shows what the thing is,
which the project decides. The owner of Croft says which, so report it like any gap. If it stays in the app, keep it in
a file of its own and draw it with `currentColor`, so that it follows the theme. Excuse a line that `croft-check`
reports there, with that reason.
