# croft

A design language for web panels and tools. It has three parts:

- [HIG.md](HIG.md): the rules, and what holds each of them.
- A React library with one look. An app brings its content, a logo and an accent colour.
- Checks: types, contrast, accessibility, and `croft-check` for apps.

## Use

An app installs the packed file of one version. It needs no registry:

```sh
pnpm add ./croft-0.1.0.tgz
```

Releases on GitHub will hold that file. Before the first release, `pnpm pack` in a clone of Croft makes it. The
package holds the library, `croft-check`, this page, the [HIG](HIG.md) with its pages, [a skill](skill/SKILL.md) for
agents, [how to move a panel](docs/moving.md) and [what changed](docs/changes.md), with which exports are stable.

Then run this in the folder of the app, and commit what it makes:

```sh
pnpm exec croft-skill
```

It links `.claude/skills/croft` to the skill of the installed package, so the skill changes with the version and is
there after each `pnpm install`. Claude Code reads skills from that folder. Another agent finds the skill by a line in
`AGENTS.md`, which the command prints. On Windows the link holds the whole path, so each person makes it again.
At a release, run `pnpm release:links`, commit and then tag: the links of these pages to the repo then name the tag.

```tsx
import { defineBrand, Page, Row, Rows, Section, Shell, CroftProvider } from 'croft'
import 'croft/croft.css'

const brand = defineBrand({ accent: '#0e7c86', accentDark: '#2cc5d2' }) // throws if unreadable
```

The app brings `react` and `react-dom` 19. `@base-ui/react` and `lucide-react` are dependencies of croft, so they are
installed with it. `dist/` holds only the code of Croft, and the app needs no patch or setting to bundle it.
[A check](https://github.com/Hax-0x0F/croft/blob/main/scripts/check-package.mjs) installs the packed file into a small app and opens it in a browser.

In the page of the app, `<meta name="color-scheme" content="light dark">` keeps a dark system from a white page while
the CSS loads, and `viewport-fit=cover` in the viewport lets the panel reach the edges of an iPhone. With a fixed
`theme`, set `data-theme` on `<html>` too, or the page follows the system until React runs.

Croft works under a strict Content Security Policy. It needs `script-src 'self'` and `style-src 'self'`, when the app
serves its own files, and no `'unsafe-inline'`, nonce or `'unsafe-eval'`. Vite's dev server adds inline styles: test a build.

## Checking an app

`pnpm exec croft-check src` finds `className`, inline styles, raw controls, raw colours, own stylesheets, other UI
libraries, own formats of times and numbers, and a `Page action` next to a `Form`. It exits with 1, so run it in CI.

To allow one line, say why on that line: `{/* croft-check-ignore: croft has no colour field yet */}`. The check prints
every allowed line. It reads line by line: it finds a raw control by the line with its name, also when the attributes
stand on the next lines, and the reason goes on that line, as in `<input // croft-check-ignore: why`. It reads one file
at a time, so it does not see a `Form` inside a component of your own. It also knows only the common UI libraries by
name. Of [an own format](docs/text.md#what-croft-check-finds) it finds less than all.

## Tables

A cell of `DataTable` and `DataGrid` is a text, a number, a time (a `Date`) or a state, `{ tone, text }`, never markup.
`''` is an empty cell, drawn as a dash. A column of a `DataTable` may have a link of its own, `href: (row) => address`.
The link of the first column is `rowHref`, which covers the rest of the row. A `DataTable` takes `search`, `filters` and
`download` as a `Workbench` does, and the app still picks the rows, with `has` of each filter and its own match for the
search.

On Start, a `Page` with `state`, a `DataTable` draws five rows. Give it all rows and `allHref`, the address of the
whole list. When there are more and `allHref` is missing, it throws in development (`process.env.NODE_ENV`, which
the bundler of the app sets, as for React), and a build for production draws five and says how many there are. The
table of values under a `Chart` is not cut.

Limits: the check needs more than five rows, so an app that is tried with little data meets it later. A `DataGrid`,
`Rows` and other lists are not cut. A column of a `DataGrid` has no `href`.

Columns that stand on their own take the type `TableColumns`, also with `useSorted`, as in
`const columns: TableColumns<Task> = [ … ]`. Without it the compiler cannot count them and refuses the table.

## A new screen

The library brings a new screen to its top and puts the focus on its title, so an app writes no code for it. A screen
is new when the path of the address changes, or the route after `#`, and its title with it: what follows `?` moves
nothing. Back and Forward return to the place where the person was.

Limits: screens that differ only after `?`, or not in the address, do not start at the top. A reload forgets the
places, and so does a router that writes over `history.state`. A place past the first 50 rows, behind `Loading` or in
the list of a `Workbench` does not come back. After Back the focus is on the title, not on the row.

## Times and numbers

The library writes every time, number, size, duration and count. An app gives a `Date` where the library takes a value,
and calls `useFormat()` for a sentence of its own: [tables and code](docs/text.md).

## Copying

`<Code copy="address">192.0.2.14</Code>` draws the value with a copy button. `copy` names the value in the words that
follow "Copy:" and "Copied:", and only text takes it. Do not put it in a `Row` that opens something.

`<Code copy="access key" secret>{key}</Code>` hides the value at first ([rules and code](docs/forms.md#in-code)).

`navigator.clipboard` is there only on https and on localhost. On plain http, as in many home networks, the button
uses the older copy command of the browser. When both refuse, it says so, selects the value and shows no check mark.

Limits: checked on localhost and on plain http in the Chromium, Firefox and WebKit of Playwright, not in Safari, not
on a phone and with no screen reader. The older command is deprecated, so a browser may drop it. A clipboard manager of
the system may keep a copied key. A cell of a table has no copy button.

## Long lists

`SelectField`, `Select`, `CheckboxField` and a filter of `useFilter` with more than 15 options get a search. The app
switches nothing on and changes no code: the number is in [`src/longlist.tsx`](https://github.com/Hax-0x0F/croft/blob/main/src/longlist.tsx). The search matches like the search of the
panel, on the label alone. A long `CheckboxField` is one field with a list, and the chosen values stand below it, also
under a long filter in the sheet of a phone. On a phone, and on a touch screen lower than 600 px, the open list covers
the window from the top, down to the keyboard.

The list is the filterable `Select` of Base UI, which Base UI marks as a preview in 1.10.0. So `package.json` pins
`@base-ui/react` to `~1.10.0`: a preview may change in a minor version. To raise it, run the screen test and try a long
list by hand.

Limits: all options are drawn at once, checked with 500 and not with thousands. A list that a server searches, groups
of options and a new option by typing are not covered. The keyboard of a phone was tested only as a shorter window, on
no real device and with no screen reader.

## The address of a list

A list keeps its view in the address when the app names it: `useFilter({ ..., address: 'who' })`, `useDateFilter` the same
way, `useSorted(rows, columns, first, { address: 'sort' })`, `useAddress('q', '')` for search and `useOpenEntry('entry')`
for the open entry. Without a name the state stays in the component. Never name a secret.

The default is the part after `?` (`searchAddress`). An app that routes with the part after `#` wraps itself in
`<AddressProvider address={hashAddress}>`. An app with a router gives an `Address` of its own, so that the router
and the library do not write past each other. `router` below stands for yours:

```ts
const address: Address = {
  read: () => router.query(),                     // without "?"
  subscribe: (changed) => router.listen(changed), // returns the way to stop
  replace: (query) => router.replace(`?${query}`),
  push: (query) => router.push(`?${query}`),      // adds a step, so that Back closes the open entry
}
```

Add `back: (under) => boolean` when the router can tell that `push` added the current step over exactly `under`,
the query as it was before the entry opened. It then goes back and returns `true`. Without it, the close button of the entry changes the current step, and one press of Back then
seems to do nothing.

Limits: the order is named by the header of its column, so a link from an app in one language keeps the filters in
another language but not the order. The scroll position is not in the address.

## Saving a few fields

`const edit = useEdit(thing)` keeps the fields of an `EditPane`: show `edit.draft`, call `edit.set`, and pass `edit`.
`onSave` gets only what changed: send that. Key the component by the thing. An emptied field is `undefined`, which JSON
leaves out, so send `null`. For a field that two people change, add `Conflict` ([in code](docs/forms.md#two-people)).

## Forms

The rules for fields and forms are in [docs/forms.md](docs/forms.md), and it says [how an app writes](docs/forms.md#in-code)
a key, `FileField` and `RowsField`.

Set `busy` of `Form` and `EditPane` in `onSubmit` or `onSave`, before anything that takes time. When sending fails,
end it and give `error`, which `Page save` takes too, so do not add a `Message` of your own.

`onSubmit`, and `onSave` of a page or a column, is not called while a field holds text that cannot be read. An error
that the app gives does not stop them, so check it there before you send.

`SignIn` with `login="name"` asks for a user name in place of an e-mail, and its errors follow.

A field may stand in `Row control`. Give it the same `label` as the row: the row shows the name, and the hint and the
error stand under the row. `DateTimeField`, `DateTimeRangeField` and a `CheckboxField` with a short list keep them
inside the row.

`NumberField` gives a number, and `undefined` also while the number is past `min` or `max`. A unit is required, and
the field writes the limits into its hint, except a `min` of 0 without a `max`. Give the unit in a form that reads well
after any number, such as `GB` or `min`.

`TimeField` gives an hour as text, `"09:30"`. `DateTimeField` gives a `Date`, and `DateTimeRangeField`
`{ from, to }` with `to` after `from`. Each gives `undefined` while it is empty or cannot be read. With `zone`, a name
such as `America/New_York`, the hours are shown and read in that zone.

Limits: `TimeField` has no day, so it does not know the two nights when the clocks change. An app that sets the value
to `undefined` cannot empty a field that is only half filled: give the form a new `key`.

## Downloading a list

`download={{ shown, all, onDownload, busy, error }}` on `Workbench`, `Page` or a `DataTable` with a search or filters draws
"Download". `shown` and `all` count rows: when they differ it is a menu, and `onDownload` gets `'shown'` or `'all'`. The app
makes the file, and the library knows nothing about its format. Give `busy` while it does, and `error`, a sentence, when it
fails. Leave `download` out while the list loads or if it did not load.

## Commands

The sections from here to the licence are for work on Croft itself, in a clone of [its repo](https://github.com/Hax-0x0F/croft/tree/main/).

[docs/adr](https://github.com/Hax-0x0F/croft/tree/main/docs/adr/) holds the decisions. The picture questions in [docs/questions](https://github.com/Hax-0x0F/croft/tree/main/docs/questions/) open from disk.

First time in a clone: `pnpm install`, `git config core.hooksPath .githooks` and, for the screen test,
`pnpm exec playwright install chromium`.

- `pnpm dev`: the demos and the accessibility test, listed below.
- [`scripts/check.sh`](https://github.com/Hax-0x0F/croft/blob/main/scripts/check.sh): every check that CI runs. `pnpm typecheck`, `pnpm lint`,
  `pnpm check` and `pnpm check:screens` are its parts.
- `pnpm check:screens`: the accessibility test without a person ([below](#the-screen-test)).
- `pnpm build`: the library, into `dist/`.

| Page | What it is |
|---|---|
| `/` | backups: devices, copies and their files, a disk with charts, sign-in at `#/sign-in`, the first run at `#/first`, and the component catalog under `Komponenty`, with every kind of time and number at `#/catalog/formats` |
| `/vacuum.html` | a robot vacuum: map, plans, history, parts |
| `/tasks.html` | tasks of a small team, and the timed trials under `Próby` |
| `/soc.html` | mock-up of a large SOC panel. It tests size, so take examples from the other three |
| `/a11y.html` | the screen test by hand: it takes several minutes in one tab. `?part=1/3`, `2/3` and `3/3` split the work, and `window.a11y` holds the result |

After each change of `main` that passes the checks, CI publishes the demos, without the test, to GitHub Pages:
[backups](https://hax-0x0f.github.io/croft/), [vacuum](https://hax-0x0f.github.io/croft/vacuum.html),
[tasks](https://hax-0x0f.github.io/croft/tasks.html) and [SOC](https://hax-0x0f.github.io/croft/soc.html). This needs
GitHub Actions as the source of Pages in the repo. The build writes the licences of all the code in the bundle to
[LICENSES.txt](https://hax-0x0f.github.io/croft/LICENSES.txt), and each page names that file in its source.

## The screen test

`pnpm check:screens` opens `/a11y.html` in a headless browser and fails on any finding. It checks every demo screen
and its states, light and dark, at 1200 and 390 px, open long lists at 1200 × 500 and
390 × 600: axe (WCAG 2.2 AA), sideways scrolling, what covers floating
parts, the phone menu and a few more. A step of a state waits up to 5 s for what it needs and names what did not come,
because [a pause of a fixed length is not enough](https://github.com/Hax-0x0F/croft/blob/main/docs/findings/screen-test.md#webkit-runs-a-due-timer-before-a-waiting-message).
A finding names the rule, the screen, the theme and the width. One browser draws at most 100 layouts (`--layouts`), and
`--parts` says how many run at once. Each part prints the free memory when it ends.

[`scripts/check.sh`](https://github.com/Hax-0x0F/croft/blob/main/scripts/check.sh) runs it in Chromium, and CI runs `check.sh` once for
each of Chromium, Firefox and WebKit. To do the same here, install that browser and set `SCREENS=webkit` for
`check.sh`, or run `pnpm check:screens webkit`. Without the browser the step says `SKIP` here and fails in CI.

Limits: the WebKit of Playwright is not Safari, so a pass says nothing sure about Safari or an iPhone. CI runs on Linux,
whose fonts differ from those of a Mac, so a layout can pass in one place and fail in the other.

## Changing the library

- Missing component? Add it here with an example in [`demo/catalog.tsx`](https://github.com/Hax-0x0F/croft/blob/main/demo/catalog.tsx), never in the app.
- It takes no `className` or `style`. Its own words go into [`src/texts.tsx`](https://github.com/Hax-0x0F/croft/blob/main/src/texts.tsx), in Polish and English.
- `--control` is the height of buttons and fields, and `--target` the size of what stands alone in the frame of the
  panel, such as a menu item. Use the one that fits, not a number.
- Raw colours live in [`src/tokens.css`](https://github.com/Hax-0x0F/croft/blob/main/src/tokens.css) ([AGENTS.md](https://github.com/Hax-0x0F/croft/blob/main/AGENTS.md) names the one exception). Add each new pair to [`scripts/check-contrast.mjs`](https://github.com/Hax-0x0F/croft/blob/main/scripts/check-contrast.mjs).
- A new screen or state goes into the list in [`a11y.html`](https://github.com/Hax-0x0F/croft/blob/main/a11y.html).

## Licence

[MIT](LICENSE). The built library contains no code of other packages. `pnpm notices` writes what `dist/` holds into
[THIRD-PARTY-LICENSES.txt](THIRD-PARTY-LICENSES.txt).