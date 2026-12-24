# What a design language for panels must know about Firefox

Report of a research agent, dated 2026-12-22. It covers Firefox on desktop and Android. No browser was opened: the defects come from reading the code next to Firefox's own source and docs. Line numbers are from the working tree of that evening, which another agent was editing, so search for the selector.

Marks:
- **[S]**: source read on 2026-12-22, listed at the end
- **[G]**: read in the source code of Firefox, release branch (162.0.x)
- **[P]**: seen in this repo
- **[J]**: my conclusion
- **[H]**: hypothesis, not checked

**Conclusion:** the CSS that Croft uses works in Firefox 162 and in the current ESR, 153. One animation is lost and nothing breaks. The gaps are in states that vanish when a person overrides page colors, in three form fields, and in requests to devices on the local network, which Firefox now blocks until the person agrees.

## 1. What to change, by value

| # | Kind | What and why | Where | Effort |
|---|---|---|---|---|
| 1 | **Defect** | **Fixed 2026-12-24.** With forced colors, a switch, a menu highlight and a chosen segment lose their mark. In Firefox a setting turns this on in any system, not only Windows (section 4) | `src/croft.css`, a `forced-colors` block | half a day |
| 2 | Idea | Since 153 a public page needs the person's consent to reach a device on the local network. "Not allowed" is a different state from "device is offline" (section 5) | HIG "Behavior" | hours |
| 3 | **Defect** | A number field accepts letters in Firefox and reports an empty value. The person sees `12a`, the app says the field is empty | `src/controls.tsx:78` | 1 hour |
| 4 | **Defect** | `TextField` cannot take `autocomplete`, so password managers guess. WCAG 1.3.5 (AA) needs it for data about the user | `src/controls.tsx:78`, `tests/rules.tsx` | hours |
| 5 | **Defect** | `SearchField` leaves the clear button to the browser. Firefox draws none | `src/work.tsx:190`, `src/texts.tsx` | 1 hour |
| 6 | **Defect** | Scrolling areas become Tab stops without a name (section 4) | `src/work.tsx:110`, `.croft-panel`, `.croft-map-side-body` | 1 hour |
| 7 | **Defect in ESR 115 only** | One link may cover the whole page (section 2). Drop `:has(a)` from one rule, and name the oldest supported Firefox | `src/croft.css:210`, README | minutes |
| 8 | Idea | Add two checks for a person: the main task with NVDA in Firefox, and "Zoom text only" at 200 % | HIG "WCAG 2.2 AA" | minutes, then each round |
| 9 | Idea | Run the demos in Firefox in CI, once with forced colors on (section 7) | `scripts/check.sh` | 1 day |
| 10 | Idea | Print styles: a queue prints only the part that is on screen [H] | `src/croft.css` | half a day, if a panel needs paper |

Suggested fixes [J]:
- **1:** use system colors on the component rules, for example `SelectedItem` with `SelectedItemText`, plus a border on `.croft-dialog` and `.croft-tip`. Do not override `--accent` in `:root`: `CroftProvider` writes it as an inline style, which wins.
- **3:** draw `type="text"` with `inputmode="numeric"` and let the app check the text. MDN gives the same advice for values that nobody counts up or down [S].
- **4:** make `autoComplete` required in the type when `type` is `password` or `email`.
- **5:** draw one clear button in the library and hide the native one in the other browsers.
- **6:** give the area `tabIndex={0}`, a role and a label. The queue list already has `tabIndex={-1}` in the working tree, which takes it out of the Tab order. That is right there, because its rows can take the focus.

## 2. Versions and what Croft uses

| Channel | On 2026-12-22 | Note |
|---|---|---|
| Release | 162.0.2, next on 2027-01-08 | [S: versions] |
| ESR | 153.9.0 | ESR 140 had its last release, 140.17, on 2026-09-29 |
| ESR 115 | 115.47.0, released 2026-12-08 | for Windows 7 to 8.1 and macOS 10.12 to 10.14 |

Versions below come from browser-compat-data 8.1.14 and web-features [S].

| Used in `src/` | Firefox from | In 162 and ESR 153 | In ESR 115 |
|---|---|---|---|
| `@layer`, container queries, `color-mix()`, `dvh`, `inert`, range media queries | 97 to 113 | works | works |
| `:has()`, `text-wrap: balance` | 121 | works | rule dropped |
| `@starting-style` | 129 | works | no entry motion |
| `::details-content` | 143 | works | `More` opens at once |
| `interpolate-size` | **not supported**, bug 1945962 is open | `More` jumps to its height and only fades in | same |
| `transition` of `content-visibility` | **not supported**, bug 1882408 is open | on closing, the content vanishes at once | same |
| `ui-monospace` | **not supported** | the next installed font: Menlo on macOS, Cascadia Mono or Consolas on Windows [J] | same |
| `-webkit-text-size-adjust` | Android only | no effect on desktop, none needed | same |

The missing motion is a good fallback: the content is there at once. HIG gives 220 ms to a change of place, and Firefox does not keep that for `More`. No code change is needed.

**The defect in ESR 115.** `.croft-table tr:has(a)` makes the row the frame for the link's `::after`, which fills it. Firefox 115 drops that rule and keeps the next one, so the `::after` fills a larger ancestor instead. The last link then lies over the page [P, not seen running]. `tr { position: relative }` without `:has()` fixes it.

Base UI's own list starts at Firefox 113 [S], so it does not rule 115 out. The proposed floor is the current ESR [J].

**Available, not needed now [J]:** anchor positioning became Baseline with Firefox 162 (2026-12-08), popover is in since 125, `ariaNotify()` since 150. The stylable `select` is behind a preference.

## 3. Rendering that changes a design

| Area | In Firefox | For Croft |
|---|---|---|
| Date and time | no `month` or `week` field on desktop. `datetime-local` has a time picker only from 154, so not in the ESR [S] | Croft has no date field yet. When it gets one, use separate `date` and `time` fields |
| Number | letters are accepted and `value` is empty [S]. The wheel does not change the value [G] | item 3 |
| Search | no clear button, the preference is off in 162 and 153 [G] | item 5 |
| Autofill | background and text get Firefox's colors with `!important` [G]. `:autofill` matches only saved logins, bug 1923525 [S] | do not style it. Do not use `:autofill` for logic |
| Select | `option` ignores the font [S] | none, Base UI draws the list |
| Scrollbars | `::-webkit-scrollbar` is not supported. Use `scrollbar-color` and `scrollbar-width` [S: release 155]. Overlay scrollbars are on for Windows and Linux [G], and the system can change that | an overlay bar takes no space and is hard to see. Do not let it be the only sign that more follows |
| Focus ring | the default is `1px auto` for `:focus-visible` [G] | Croft draws its own 2 px ring with a 2 px offset, the same as Acorn [G] |
| Clicked button | takes focus on macOS too, for web pages [G]. Safari differs [S: MDN button] | none. A comment in Base UI says the opposite, and it looks out of date |
| Map wheel | delta is in pixels if the page has not read `deltaMode` first [G]. A trackpad pinch arrives as a wheel event with `ctrlKey` [G] | `src/map.tsx` relies on both and is right. Do not add a read of `deltaMode` |
| Sticky header | no known limit for `th` in a scrolling area. Not tested [H] | none |
| Theme color | no `theme-color` support [S] | do not count on it to mark a state |

**Text-only zoom.** "Zoom text only" is a setting in Firefox [G]. It enlarges text and leaves pixel sizes and media queries alone, so a phone layout does not come to the rescue [J]. Firefox itself warns that some sites may then display badly [G].
- On Android, "Automatic font sizing" is on by default and follows the system text size [G, S: bugs]. A person with large system text gets this without choosing it in Firefox.
- Most Croft controls use `min-height`, so they grow. Look first at the badge (17 px high), the 60 px reserved for the phone menu and the 356 px map column [P, J].
- Labels on the map do not grow, because Firefox turns text zoom off for SVG text [G].

**Print.** Croft has no print styles [P].
- `.croft-bench` is one window high and hides what does not fit, so the rest of a queue should be missing on paper [H].
- When backgrounds are off, Firefox darkens light text by itself [G]. A dark panel stays readable, but labels lose their fill.
- With backgrounds on, a dark panel prints dark: the theme hangs on `data-theme`, not on the media query [J].

## 4. Accessibility and user settings

**Forced colors.** The settings page has "Website contrast" with three choices: automatic, off and custom [G]. "Custom" sets `forced-colors: active` on any system. Automatic is the default on Windows, off elsewhere. Increase Contrast on macOS sets only `prefers-contrast: more` [S: media queries].

Firefox then ignores the page's colors for text, background, border and outline. It drops `box-shadow` and gradients, and keeps transparency and system colors [G]. What this did to Croft before the `forced-colors` block of 2026-12-24 [P, J]:

| Part | Result |
|---|---|
| `Switch` (`.croft-thumb`) | the thumb is only a background. On and off look the same |
| Menu and select (`.croft-item[data-highlighted]`) | no mark on the item under the keyboard, and its outline is off |
| `Segmented` | only the font weight shows the choice |
| Open row in `DataGrid`, current item in the menu | the fill is gone. The menu item stays bolder |
| `Meter` and trend bars | the bars vanish. The numbers stay |
| Dialog, tooltip | no edge, because the shadow is gone and there is no border |
| Checkbox, fields, focus ring | fine |
| Map, ring chart, `Glyph` | keep Croft's colors |

- MDN says that SVG `fill` and `stroke` are forced too. Firefox's list of ignored properties does not contain them [G], so I trust the code.
- `prefers-color-scheme` follows the darkness of the chosen background [G]. `theme="system"` therefore gives a fitting map.
- Mozilla's checklist asks for real borders where a shadow marked an edge, a selected state that does not hang on hue or opacity, and no reduced opacity for "disabled" [S]. `.croft-switch[data-disabled]` uses opacity [P].

**Keyboard**
- Tab reaches links and buttons on macOS by default since 127 (bug 1036966) [S]. A person can turn this off in the settings.
- Any HTML area that can scroll is a Tab stop, unless it has a `tabindex` of its own [G]. Chrome does this only when nothing inside can take the focus [S: Chrome report]. So a pane with buttons gets one more stop in Firefox.
- Single keys as shortcuts can collide with "search when you start typing" and with quick find on `/` [H].

**Screen readers.** In the WebAIM survey of July and August 2026, 15.9 % use Firefox most: NVDA with Firefox 9.1 %, JAWS with Firefox 5.0 % [S]. HIG.md asks only for VoiceOver. A table whose rows become `grid` or `flex` on a phone keeps its meaning in current browsers, Firefox included, according to a 2023 test [S: Roselli].

**Privacy settings**

| Setting | Who has it | What a panel notices |
|---|---|---|
| Default protection | everyone | cookies of other sites are kept apart [G]. Clocks are rounded to 1 ms [G] |
| Strict protection | a choice, and private windows for part of it | noise in data read from a canvas, fewer fonts, a rounded number of processor cores [G]. Color scheme and clocks are **not** changed [G] |
| Resist Fingerprinting | a hidden preference, not advised for most people [S, search summary] | the page is always told "light" and "no reduced motion" [S: DevTools docs]. Clocks step by 16.67 ms [S, search summary] |

- With the last setting `theme="system"` is always light. A panel should offer a choice of theme, not only the system's [J].
- Croft draws no canvas and guards `localStorage` with `try` [P], so nothing breaks.

## 5. Panels that talk to devices

Firefox asks the person before a public page may reach the local network, WebSocket connections included. Mozilla's tracker says this is on by default for desktop from 153, and the preference is on in the 162 and ESR 153 code [S, G]. Opening a local address directly is exempt [G]. A panel served from the device itself should not be affected [J].

Proposed HIG line [J]: "When the browser blocks the way to a device, say so and say where to allow it. Do not show the device as offline." This follows the first principle, the true state before a fast one. Consent can end: a temporary one lasts 24 hours [G].

## 6. What Mozilla recommends

Acorn is the design system for Firefox itself, not for websites, so it is an example and not a rule. What applies to panels:
- **Tokens in three layers:** raw value, meaning, component. High contrast values sit in their own layers at the token level [S]. Croft has the first two layers and no contrast layer [P].
- **Sizes:** buttons of 24, 32 and 40 px, a focus ring of 2 px with an offset of 2 px [G]. Croft's 38 px, and 44 px on touch, is larger than the middle size.
- **Focus states may not be left out**, and AA contrast is the minimum with AAA as the aim [S, search summary]. Croft's floor is AA ([ADR 0003](../adr/0003-wcag-2-2-aa-is-the-floor.md)).
- **Color never carries a state alone** [S: checklist]. This agrees with HIG.md.

Interop 2026, the shared plan of the browser makers, includes anchor positioning, view transitions, `zoom`, `closedby` on dialogs and `popover="hint"` [S]. It does not list `interpolate-size` among the parts I read.

## 7. What to measure, and with what

| Tool | Use |
|---|---|
| Firefox Profiler (Performance panel) | long tasks, style and layout work. Record a filter change in a long `DataGrid` and a drag on the map [J] |
| Web Vitals in the page | LCP since 122 and INP since 144 work. Layout shift, long tasks and long animation frames are not supported [S], so measure those in Chrome |
| Accessibility Inspector | names, contrast, color blindness, and "Show tabbing order", which reveals item 6 [S] |
| Emulation panel in the Inspector | light and dark, reduced motion, print [S]. Forced colors are missing, bug 1591539 [S] |
| Preference `browser.display.document_color_use` = 2 | forces colors on any system [G]. Set it in a test profile, so CI can check item 1 |

axe does not see that a state vanished in forced colors [J]. Item 9 needs screenshots or a check of computed colors.

## 8. Not checked

- No defect was seen in a running Firefox. Forced colors, print, ESR 115 and text-only zoom need a look first.
- Whether NVDA reads anything useful at a nameless scrolling area.
- Whether Firefox asks for local network consent on Android.
- Speed: nothing was measured.
- Support pages of Mozilla refused automated reading, so a few claims rest on search summaries. They are marked.

## Sources

All read on 2026-12-22. Dates are those of the page, where it shows one.

- [Firefox versions](https://product-details.mozilla.org/1.0/firefox_versions.json) and [release dates](https://product-details.mozilla.org/1.0/firefox.json)
- [browser-compat-data](https://github.com/mdn/browser-compat-data) 8.1.14 (2026-12-17), [web-features](https://github.com/web-platform-dx/web-features), [Base UI browser list](https://github.com/mui/base-ui/blob/master/.browserslistrc)
- MDN release notes for developers, 144 to 162, mainly [150](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/150), [155](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/155) and [162](https://developer.mozilla.org/en-US/docs/Mozilla/Firefox/Releases/162)
- MDN: [forced-colors](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/forced-colors), [number input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/number), [autocomplete](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete), [button](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button), [deltaMode](https://developer.mozilla.org/en-US/docs/Web/API/WheelEvent/deltaMode)
- [Firefox source](https://github.com/mozilla-firefox/firefox), branches `release` and `esr153`: `StaticPrefList.yaml`, `firefox.js`, `forms.css`, `ua.css`, `svg.css`, `nsIFrame.cpp`, `nsLayoutUtils.cpp`, `PreferenceSheet.cpp`, `InputData.cpp`, `cascade.rs`, `longhands.toml`, `RFPTargetsDefault.inc`, `tokens-shared.css`, `preferences.ftl`, `Settings.kt`
- Mozilla docs: [high contrast checklist](https://source.firefox.dev/docs/accessible/HCMCSSChecklist.html), [contrast media queries](https://source.firefox.dev/docs/accessible/HCMMediaQueries.html), [DevTools](https://source.firefox.dev/docs/devtools-user/index.html) (read in the source tree)
- [Acorn design tokens](https://acorn.firefox.com/latest/desktop/styles/design-tokens/overview-YYp6MVjt) (2026, no date), Acorn button and typography (search summaries)
- Bugs: [1945962](https://bugzilla.mozilla.org/show_bug.cgi?id=1945962), [1882408](https://bugzilla.mozilla.org/show_bug.cgi?id=1882408), [1923525](https://bugzilla.mozilla.org/show_bug.cgi?id=1923525), [1036966](https://bugzilla.mozilla.org/show_bug.cgi?id=1036966), [1591539](https://bugzilla.mozilla.org/show_bug.cgi?id=1591539), local network [1481298](https://bugzilla.mozilla.org/show_bug.cgi?id=1481298), [2033733](https://bugzilla.mozilla.org/show_bug.cgi?id=2033733) and [2054512](https://bugzilla.mozilla.org/show_bug.cgi?id=2054512), Android text size [1845917](https://bugzilla.mozilla.org/show_bug.cgi?id=1845917) (search summary)
- [Launching Interop 2026](https://hacks.mozilla.org/2026/02/launching-interop-2026/) (2026-02-12), [WebAIM survey 11](https://webaim.org/projects/screenreadersurvey11/) (1,780 answers, not a controlled sample), [tables and CSS display](https://adrianroselli.com/2018/02/tables-css-display-properties-and-aria.html) (update of 2023-10-07)
- [Resist Fingerprinting](https://support.mozilla.org/en-US/kb/resist-fingerprinting) (search summary), the [Chrome report](browser-chrome.md) for Chrome's behavior
