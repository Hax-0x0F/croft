# What the library does for WCAG 2.2 AA

For someone who changes a component, or who has to show how a panel meets a criterion. The library does all of this by
itself, except where a row says "person". [HIG.md](../HIG.md#wcag-22-aa) says what a person checks before a screen is
done, and [ADR 0003](https://github.com/Hax-0x0F/croft/blob/main/docs/adr/0003-wcag-2-2-aa-is-the-floor.md) why AA is the floor.

| Criterion | How |
|---|---|
| 1.3.5 Input purpose | `SignIn` names its fields for the browser. In other forms the project gives `autoComplete` on each `TextField` about the person (person) |
| 1.4.1 Color | a label has a word, map marks have different shapes, a selected room has an outline and a number |
| 1.4.3, 1.4.11 Contrast | `pnpm check` computes all color pairs, `defineBrand` rejects an unreadable accent |
| 1.4.10 Reflow | the layout at 390 px has no sideways page scroll, except in a map. A `DataGrid` has two lines for each entry there |
| 1.4.13 Content on hover or focus | a tip stays while the pointer is over it, and Escape closes it |
| 2.2.1 Timing | a message with "Undo" stays until someone closes it or does the next thing. Before a session ends a row says so and one press stays, a screen reader hears it again in the last minute, and after the end what was typed is kept for the same person (person for the time of the warning) |
| 2.4.1, 2.4.2 Navigation | "Skip to content", "Skip the list" before a long list, the tab title |
| 2.4.3 Focus order | focus on the title of a new screen, the bar for selected rows comes before the list, a removed pill, bar or row of the bottom box passes the focus on, signing in again takes the focus and gives it back, and Tab out of the list under the bell closes it and leaves the focus on the bell |
| 2.4.11 Focus visible | a map element selected with the keyboard moves into view |
| 2.5.7 Dragging | a zoomed map also has arrows. The width of a column also changes from a menu and with the arrow keys |
| 2.5.8 Target size | at least 24 px, on a touch screen buttons, fields and menu items are 44 px. A day in a calendar is narrower than that |
| 3.3.1 Errors | text next to the field, focus on the first field with an error |
| 3.3.8 Authentication | `SignIn` allows paste and password managers |
