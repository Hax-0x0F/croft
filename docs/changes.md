# What an app has to change between versions

For an app that moves to a later version of Croft. Each version has a section, the newest first, with the types that
changed, what `croft-check` reports now and the [rules of the HIG](../HIG.md) that changed, each with what the app
does. A change of Croft that gives an app work adds its line here, under the next version, in the same commit.

Install the new file, run the type check and `croft-check`, and then read the rules: no check finds what they ask.

## Stable and beta

Each export of the library has one of two marks in its types:

- `@beta`: what it takes may change in any version, and this page says how.
- `@stable`: the owner of Croft expects what it takes to stay.

Nothing is `@stable` yet, because no version has been released.

## Next version, after 0.1.0

Not released. It is compared with the first state of 0.1.0. An app that linked a later state by path has done a part of
this already.

### Types

| What | Changed | What the app does |
|---|---|---|
| `CroftProvider` | `lang` is required | give the language of the app's own words |
| Two people change one field | new: `Conflict` among the fields of an `EditPane`, a `Form` or a page with `save` asks which value stays ([in code](forms.md#two-people)) | add it where others change the same things, with `useEdit` for those fields, and have the server refuse a save over a newer version |
| `useEdit` | `Edit` has new `clashes`, `settle` and `discard`. `changes` and `changed` leave out what the saved thing holds already, lists and plain objects are compared by what they hold, and `null` is the same as a missing value | a test or a wrapper that makes an `Edit` by hand adds all three. Discard with `edit.discard`. Give `useEdit` what the server holds, and no optimistic update: one that is rolled back loses what was typed |
| `GridColumn` | new, optional `width`, not on a column with `fill`. The type is now a union, so an `interface` cannot extend it | give `width` where the app knows a good start. Use `type` and `&` in place of `extends` |
| `disabled` of `Button`, `Switch`, `ConfirmButton`, `NoteButton`, actions and menu items | takes the reason, a sentence, or `false`, and not `true` | write `disabled={offline && 'No connection.'}`. A test that looks for `:disabled` looks for `aria-disabled` |
| `ConfirmButton` | `danger` is required | say whether the action destroys or overwrites |
| `cell` of `DataTable` and `DataGrid` | a text, a number, a moment or `{ tone, text }`, not markup | return `{ tone, text }` for a `Status`, use `code` on the column for `Code` and `href` on a `DataTable` column for a link. `''` is an empty cell |
| A link in a `DataGrid` cell | gone | put it in the details |
| Columns that stand on their own | `columns` of a `DataTable` takes one to five, which a plain array does not say | give them the type `TableColumns<T>`, also in place of `UpTo5<Column<T>>` |
| `SignIn` | new, optional `login`; `onSubmit` gets the e-mail or the user name | a panel with user names gives `login="name"` |
| `Shell` | new, optional `session` ([rules](session.md#the-session)) | give who is signed in, when the session ends, how to sign in again and, in `onNotMe`, the way to the sign-in screen. Give a new `user` in the same update that takes `ended` away, keep nothing of a person around the `Shell`, and open a provider in a new window |
| `SignIn` | new: `provider` in place of the password, for a panel that signs people in through an outside provider ([rules](session.md)) | give `provider`, keep the address that the person came from across the way there, and check it with `returnAddress` and again in the server |
| A `DataTable` on a `Page` with `state` | draws five rows | give all rows and `allHref`. With more rows and no `allHref` it throws in development |
| A list that the server gives in parts | new: `useParts`, and `parts` of `DataTable` and `DataGrid` in place of `rows` ([rules](lists.md#a-list-in-parts)) | replace its own pages or its own loading of parts. Give `sort` only to columns that the server can sort by, and hold the order in the app |
| `selection` of a `Workbench` | with a list in parts it is `{ of: parts, actions }`. New, optional `failures`. The type `Selection` is now a union | handle both forms of `parts.picked` in each action. For an action that fails for some rows, leave those selected and give `failures`. Delete an own dialog with the reasons |
| `checked` of `DataGrid` | a row that leaves the list leaves `checked`, and the grid calls `onCheck`. It stayed there unseen and was selected again when it came back | delete own code that drops hidden rows from the selection. Code that relied on a hidden row staying selected has to change |
| `search`, `filters`, `download` of `DataTable` | new, and the type check does not ask for them. With a search or filters the table takes no `onClearFilters`, and on a phone its order is in the sheet of filters | give the search and the filters of a plain table to it, and delete the group or the row that held them |
| `Form` | `changed` is required | say whether the person changed something |
| `<Highlights items>` | gone, `Highlights` is only a type | `<Page highlights={[…]}>` |
| `actions` of `Pane` | a list of actions, not markup | give `label`, `onPress` and, where it applies, `danger`, `note` or `question` |
| `side.secondary` of `MapScreen` | gone | `side.actions`, a list as above |
| `search` and `add` of a `Workbench` | new, and the type check does not ask for them | move the search field and the add button out of `tools` |
| `Meter` | `limits` is required | give the limits, or `false` when no share is a problem |
| `MapNode`, `MapLink` | `tone` is required | say how serious the state is |
| `MapDevice` | `active` is required | say whether the device works now |

Only for an app that linked a later state of 0.1.0: `RadioField` is now `ChoiceField`, `since` of `Shell lost` is a
`Date`, and `when` of `Timeline` and `Comments` is a moment and not a text.

### The page of the app

Before React runs, `croft.css` now gives a dark system a dark page. An app with a fixed `theme` of `CroftProvider`
sets the same as `data-theme` on `<html>`, or the page follows the system until then
([README](../README.md#use), which also says what else the `<head>` holds).

### A new screen

The library now brings a new screen to its top, puts the focus on its title and, on Back, returns to the place
([README](../README.md#a-new-screen)). An app deletes its own `scrollTo` on a change of the route. An app that names an
open entry in the path moves it after `?` with `useOpenEntry`, or the entry opened from another screen starts at the
top.

### croft-check

| Reports now | What the app does |
|---|---|
| Other UI libraries and stylesheets | move to parts of Croft |
| Short and functional colours, such as three digits or `rgb()` | keep raw colours inside `defineBrand` |
| A raw control with its attributes on the next lines | use a part of Croft |
| `Page action` next to a `Form` | drop the action, the form has the main button |
| `croft-check-ignore` without a reason | write `croft-check-ignore: why` |
| `toLocaleString` and `Intl` formatters of times, numbers and plurals | use a moment or `useFormat()` |

### Rules of the HIG

The HIG grew from a page to the rules of whole panels. These ask for work on screens that exist. The library does the
rest by itself.

| Rule | Changed | What the app does |
|---|---|---|
| A screen answers one question | new | split a screen that answers two. Work to go through becomes a Queue |
| Start | opens with what matters most now, not with the worst problem, and shows at most five rows | pick the sentence, order the rows, give `allHref`. A panel without data shows one sentence and one button |
| Screen types and their width | Form is only for many fields. Start and Details have a second column | move groups of less weight into `Page aside` |
| Where a thing is edited | new: no form in a dialog | up to six fields go into the right column, more onto a page |
| Settings are saved together | new | hold the changes back until `Page save` |
| Leaving with unsaved changes asks | new | give `changed` and `changes` |
| Fields are checked on "Save" | new | give `error` whenever a value is wrong, also before a press |
| Optional fields are marked | new | give `optional` |
| A form is not sent twice, and a failed send says why | new | give `busy` and `error` |
| A save over somebody else's newer value asks first | new ([rules](forms.md#two-people-and-the-same-field)) | give `Conflict` who saved last and when |
| One main button at a time | was one for each screen | pick the one action that matters most |
| Red is only for what destroys | new | give `danger` only to what destroys or overwrites |
| What cannot be used says why | new | write the reason, and who can |
| One value in a cell | new: no second line, a state that is well stays as gray text | move the rest into the details |
| Times, numbers, sizes and counts | the library writes them | give moments and numbers, delete own formats |
| Lost connection, failed load, empty lists | new: one bar, `Failed`, three kinds of empty | give the time of the data, a sentence, how to try again, and switch off what cannot be sent |
| The end of a session | new: a warning with a button to stay, which in the last minute is the only main button, signing in over the page for the same person, and "This is not me" to the sign-in screen | give `Shell session`, at least 20 seconds before the end, and have a sign-in screen |
| The box at the bottom | the bars of saving and of a lost connection are rows of one box | nothing, the library does it. A test that looks for `.croft-toast` no longer finds them |
| Running work | new | give `Shell work` for what runs for minutes, and put its result into the notices |
| A list can be sorted, and keeps its view in the address | new | give `sort` to columns that people compare, and `address` to filters and the order |
| A value that people carry elsewhere has a copy button | new | `Code copy` for an address, a key or an identifier. A key is `secret` |
| A field about the person says what the browser may fill in | new | give `autoComplete` |
| Help | a sentence about one thing is now a tip on it | keep longer text in `Shell help` |
| A long text is cut | new: a table, a list on a phone, the menu and the value of a row cut what does not fit, with the whole in a tip ([rules](text.md#long-texts)). A table with a long text did wrap it | show the whole of each long name in the details of its entry, in a title or `Facts`. A test that looks for the text still finds it |
| Lines between columns | a `DataTable` and a `DataGrid` draw them over the whole list. A table too narrow for five columns draws them closer and wraps words and states | nothing, the library does it. Look at your widest tables beside an open column |
| The width of a column | new: a person changes it in a `DataGrid`, and the browser keeps it under the name of the app and the `label` of the list ([rules](lists.md#the-width-of-a-column)) | give each list a `label` of its own that does not change. Give a state as `{ tone, text }`, or it is cut like a name. A test that presses `.croft-grid th button` also finds the handles |
| Menu on a phone | at most five places, the account is in "More" | order the main items with the most used first, keep their names short |
| A missing part | new: report it, do not work around it | tell the owner of Croft |
