# What a design language for panels must know about Chrome and Edge

Report of a research agent, dated 2026-12-22. It covers Chrome and Edge on desktop and Chrome on Android. No browser was opened: the defects come from reading the code next to the specs and vendor docs. Line numbers are from the working tree of that afternoon, which another agent was editing, so search for the selector.

Marks:
- **[S]**: source read on 2026-12-22, listed at the end
- **[P]**: seen in this repo
- **[J]**: my conclusion
- **[H]**: hypothesis, not checked

**Conclusion:** the CSS that Croft uses works in every Chrome and Edge that companies still run. The gaps are elsewhere: Windows contrast themes hide states, popups and dialogs do not fit small windows, and no rule covers a tab that the browser puts to sleep.

## 1. What to change, by value

| # | Kind | What and why | Where | Effort |
|---|---|---|---|---|
| 1 | **Defect** | **Fixed 2026-12-24.** In a Windows contrast theme several states vanish, because only a background shows them (section 4) | `src/croft.css`, a new `forced-colors` block | half a day |
| 2 | **Defect** | A long list or menu runs off the window and cannot scroll. `.croft-popup` sets no height limit, and an open select locks the page scroll | `src/croft.css:277` | minutes |
| 3 | **Defect** | **Fixed 2026-12-24.** A dialog taller than the window is cut off. This is likely at 300 to 400 % zoom, which HIG.md asks a person to check | `src/croft.css:282` | minutes |
| 4 | Idea | Say how old the data is, and refresh when the tab comes back. Edge now sleeps tabs after 15 minutes (section 5) | HIG "Behavior", a hook and a line in `Page` | 1 to 2 days |
| 5 | **Defect**, likely | A sideways swipe past the end of a wide queue can go Back in history. A pull down on a phone can reload the panel | `.croft-bench-list`, `.croft-pane-body`, `.croft-panel`, `.croft-popup` | minutes |
| 6 | **Defect** | **Fixed 2026-12-24.** In a dark system the page is light until React runs: the dark colors hang only on `data-theme`, which `CroftProvider` sets | `src/tokens.css:59`, `src/theme.tsx:73`, README | hours |
| 7 | **Defect** | The phone menu uses the bottom padding that Chrome tells sites to avoid. Chrome then keeps its own bottom bar on screen | `src/croft.css:480` | 1 hour |
| 8 | **Defect** | `TextField` offers `password` and `email` but no `autocomplete`, so password managers must guess. WCAG 1.3.5 needs it for data about the user | `src/controls.tsx:78`, `tests/rules.tsx` | hours |
| 9 | Idea | Limit the rows a `DataGrid` draws at once. Row virtualization by CSS does not work in a table (section 6) | HIG "Behavior", `src/work.tsx` | 1 day |
| 10 | Idea | Name the supported browsers and run the demos in Chromium in CI: contrast theme, 400 % zoom, print, a long list | README, `scripts/check.sh` | 1 to 2 days |

Suggested fixes [J]:
- **2:** `max-height: var(--available-height); overflow-y: auto; overscroll-behavior: contain`. Base UI sets the variable and its own select example uses it [P].
- **3:** `max-height: calc(100dvh - 32px); overflow-y: auto`.
- **5:** `overscroll-behavior: contain` on the four scrollers. Chrome says `contain` on `html` stops overscroll navigation [S: overscroll], but that also removes a gesture people use on normal pages.
- **6:** repeat the dark tokens under `prefers-color-scheme: dark` for a root without `data-theme`, and add `<meta name="color-scheme" content="light dark">` to the page. A saved choice of theme still needs a small script in the page head.
- **7:** the pattern from Chrome: pad with `env(safe-area-max-inset-bottom, 36px)` and move the bar with `bottom: calc(env(safe-area-inset-bottom, 0px) - …)` [S: edge-to-edge]. Test it on an iPhone too.
- **8:** make `autoComplete` required in the type when `type` is `password` or `email`.

## 2. Versions

| Channel | Version on 2026-12-22 | Rhythm |
|---|---|---|
| Chrome stable | 159 | 2 weeks since 153 (September 2026) |
| Chrome extended stable | 156 | 8 weeks |
| Edge stable | 159 | 2 weeks since 152 (August 2026) |
| Edge extended stable | 156, next is 160 in the week of 2027-01-07 | 8 weeks, managed devices only |

[S: ChromiumDash, Edge release schedule, two-week release]

Two years ago extended stable was 130. That is the oldest version considered here.

## 3. What Croft uses, and what could replace code

**Used today.** Versions and Baseline status come from the `web-features` 3.51.0 data [S].

| Feature | Chrome and Edge from | Baseline | In 130 |
|---|---|---|---|
| `@layer`, `:has()`, container queries, range media queries, `inert`, `dvh`, `color-mix()`, CSS nesting | 99 to 120 | widely available | works |
| `text-wrap: balance` | 114 | widely available | works |
| `@starting-style`, `transition-behavior` | 117 | newly, 2024-08 | works |
| `interpolate-size` | 129 | **no**, not in Firefox or stable Safari | works |
| `::details-content` | 131 | newly, 2025-09 | the rule is dropped, so "more" opens at once without motion |
| `ui-monospace` font | never | no | the next font in the list is used |

So nothing breaks in 130. The two newest features only add motion, and that is a good pattern to keep.

**Could replace code.** Base UI promises only widely available features [P], so it will be late to adopt these.

| Feature | Chrome from | Baseline | Verdict [J] |
|---|---|---|---|
| Popover | 114 | newly, 2025-01 | no gain while Base UI draws the popups |
| Anchor positioning | 125, complete in 157 | newly, **2026-12-08** | wait. The default of `position-anchor` changed in 127, 144 and 151 |
| Customizable `select` | 135 | no: Firefox lacks it, Safari has it from 27 | wait. Good later for `Select`: the browser does keyboard, focus and the top layer |
| View transitions, one document | 111 | newly, 2025-10 | could replace `useSettlingRows`, but it freezes the page while it runs [H]. The version for one element (147) is Chromium only |
| Scroll-driven animations | 115 | newly, 2026-10 | no use: HIG says motion answers an action |
| `sibling-index()` | 138 | newly, 2026-08 | could replace `--i` in the trend chart. Small gain |
| `contrast-color()` | 147 | newly, 2026-04 | no: `defineBrand` also rejects bad colors |
| `field-sizing` | 123 | newly, 2026-06 | good for a future multi-line field |
| `<dialog closedby>` | 134 | newly, 2026-12-14 | wait for Base UI |

## 4. Contrast themes and other user settings

In forced colors the browser replaces background, border, outline and text colors, and sets `box-shadow` to none. A background keeps only its transparency. Inline SVG keeps its own colors [S: CSS Color Adjust]. Chrome advises against showing a state only by background or shadow, and suggests system colors such as `Highlight` [S: color guide].

What this did to Croft before the `forced-colors` block of 2026-12-24 [P, J]. The ring chart now takes system colors:

| Part | Result |
|---|---|
| `Switch` (`.croft-thumb`) | the thumb has only a background, so on and off look the same |
| Menu and select (`.croft-item[data-highlighted]`) | the item under the keyboard has no mark, and its outline is off |
| `Segmented` | the choice differs only by font weight |
| Open row in `DataGrid`, current item in the menu | the fill is gone. The menu item stays bold |
| `Meter`, trend chart | the bars vanish. The numbers stay |
| Tooltip | no edge around the text |
| Focus ring, field borders, checkbox mark | fine |
| Map, ring chart, `Glyph` | keep Croft's colors. With `theme="light"` forced and a black contrast theme, dark lines lie on black |

- With `theme="system"` the last row is fine: a dark contrast theme also reports `prefers-color-scheme: dark` [S: CSS Color Adjust].
- `prefers-reduced-motion` is handled [P]. `prefers-contrast: more` is optional: Chrome suggests it only for designs with weak accents [S: color guide].
- **Text size on Android:** Chrome ignores the system text size unless the page has `<meta name="text-scale" content="scale">` (146, Chromium only) [S]. Croft's font sizes are in `rem`, so it is a candidate for the README. Test the 60 px phone menu first [J].
- **Automatic dark mode on Android:** only `color-scheme: only light` opts out. Croft says `light` [S: Auto Dark Theme, P]. The page describes a trial from 2021. Whether people have it on today is unknown.
- **Screen readers:** in the WebAIM survey of July and August 2026, 52 % use Chrome most and 24 % Edge. JAWS with Chrome (31 %), NVDA with Chrome (17 %) and JAWS with Edge (17 %) lead. VoiceOver with Chrome has 1.6 % [S]. HIG.md asks only for VoiceOver, so add one run with NVDA, which is free [J].
- Since 138 Chromium talks to Windows accessibility tools directly (UI Automation) [S: UIA]. Narrator results from before 2025 are out of date [J].
- **Keyboard:** since 132 a scroller without focusable content is a Tab stop [S: scrollers, release notes 132]. `.croft-raw` gets one, and so does a detail pane without buttons in its scrolling part, both without a name. Chrome's table guide gives the wrapper `tabindex="0"`, `role="region"` and a label [S]. The queue list has none of these [P].

## 5. A panel that stays open all day

| What the browser does | When |
|---|---|
| Runs timers once per second | the tab is hidden |
| Runs chained timers once per minute | hidden for more than 5 minutes, and not exempt |
| Freezes the page: no timers, no network events | Energy Saver on, hidden and silent for more than 5 minutes, and heavy on the processor |
| Edge puts the tab to sleep | **after 15 minutes by default since Edge 152**, before that after 2 hours |
| Discards the tab. A return reloads the page | Memory Saver, or some days in the background in Edge |

[S: timer throttling, freezing, memory saver, Edge sleeping tabs]

What follows [J]:
- After a pause the screen can show old data as if it were current. That breaks the first rule in HIG.md, "true state before fast state".
- Proposed rule: a live screen says when its data is from as soon as it is late. On `visibilitychange` it asks again and marks the old state until the answer comes.
- Save filters, the open entry and unsent text when the tab becomes hidden. Chrome gives no event before a discard [S: memory saver].
- A number in the bell is not an alarm. If someone must be reached, the app needs push messages.
- Whether an open WebSocket keeps an Edge tab awake: I found no source.

## 6. Speed

- Good values today, for 75 % of visits: LCP up to 2.5 s, **INP up to 200 ms** (poor above 500 ms), CLS up to 0.1 [S: vitals, INP].
- Hash navigation, which the demos use, was invisible to these metrics. Chrome 151 added soft navigations, and the public data has had trial values since October 2026 [S: soft navigations].
- `content-visibility` cannot skip table rows. It needs size containment, which has no effect on internal table boxes [S: CSS Contain]. It works on a whole section or a side column.
- Lighthouse has warned from 800 nodes and complained from 1,400 [S: DOM size]. A `DataGrid` row with 8 columns, a checkbox and a status is about 16 nodes by my count, so 100 rows go past both numbers.
- Each arrow key with an open entry calls `onSelect`, and all rows render again [P]. Whether that passes 200 ms at 500 rows is not measured [H].
- Proposed rule [J]: draw at most about 200 rows, then "show more". Measure before adding a virtual list, because that breaks find-in-page and row counts for screen readers.

## 7. What changes a design

| Topic | In Chromium | For Croft |
|---|---|---|
| Scrollbars | on Windows and Linux 15 px wide and they take space, Fluent style by default since 136 [S] | going from a short page to a long one shifts the content. `scrollbar-gutter: stable` fixes it but leaves an empty strip beside the queue and the map. Ask the owner with pictures |
| `100vw` | includes the scrollbar, except since 145 when the page reserves space for it [S] | `.croft-panel` on a narrow window loses 15 px on the left. Use `100%` |
| Font on Windows | `system-ui` is Segoe UI, which has 400, 600 and 700 but no 500 or 650 [S, H for the mapping] | by the font rules 500 becomes 400 and 650 becomes 700. Use only 400, 600 and 700 to look the same everywhere |
| Fixed-width font | `ui-monospace` does not work [S] | `.croft-raw` has its own list without Cascadia and Consolas. Use `var(--mono)` |
| Text on Windows | darker since 132, and it follows the ClearType setting [S] | nothing to do |
| Date field | the format follows the browser's language, not `lang` [S: MDN] | show dates as text in the app's language. Say the expected format beside a date field |
| Autofill | sets background and text with `!important` [S: autofill guide] | leave it. People read that color as "filled in for you" |
| Number field | arrows and the wheel can change a value [H] | for ports and identifiers use text with `inputmode="numeric"` |
| Print | dark backgrounds are not printed by default [H] | there are no print styles [P]. A queue prints one screen, because its list scrolls inside. Add styles only if a panel needs paper |

## 8. What the vendors recommend

- **Modern Web Guidance** from Chrome is a set of short guides written for AI coding agents [S]. It could stand beside `croft-check`: Croft says which component, the guides say how the platform works. It holds back features of one engine unless a project opts in.
- It agrees with Croft on container queries for tables, column names inside stacked cells, visible labels, and errors tied to fields.
- It differs in one place: radio buttons for 2 to 5 options, Croft allows 2 to 4. Neither gives a study.
- **Baseline** says "widely available" 30 months after all core browsers have a feature. Proposed line for the README [J]: behavior needs widely available features, motion may use newer ones.
- **Install:** the prompt needs HTTPS, a manifest with a name, a start address, a display mode and icons of 192 and 512 px [S]. A service worker is not in the list. A manifest belongs to the app, not to the library.
- **Panels in a home or office network:** since 142 a public page needs permission to reach a local device, and needs HTTPS for it [S: local network]. Since 154 Chrome asks before it opens an `http` page [S: release notes 154]. Google says this default covers public sites, not private addresses.

## 9. Tools for CI

| Tool | What it adds | Fits a library? |
|---|---|---|
| Playwright 1.66 with Chromium | emulates `forcedColors`, contrast, reduced motion and print. Could run `a11y.html` and measure a long list | yes, first choice |
| axe-core, in use | contrast and names. It does not see that a state vanished in forced colors [J] | yes, already here |
| Lighthouse 13.9 | load and blocking time. It cannot measure INP without a user [S: vitals] | only for the demos, low value |
| DevTools, Rendering tab | emulates forced colors by hand [S] | for people |

## 10. Not checked

- No defect was seen in a running browser, and none on Windows or Android. Emulation does not show a real Windows theme.
- Whether the swipe in item 5 goes Back on each system. It depends on the touchpad settings.
- The font mapping on Windows, and what `system-ui` gives on each Linux desktop.
- Speed of `DataGrid` with many rows.

## Sources

All read on 2026-12-22. Dates are those of the page, where it shows one.

- [ChromiumDash releases](https://chromiumdash.appspot.com/releases), [two-week release](https://developer.chrome.com/blog/chrome-two-week-release) (2026-03-03), [Edge release schedule](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-release-schedule) (2026-12-10)
- [web-features](https://github.com/web-platform-dx/web-features) 3.51.0 and [browser-compat-data](https://github.com/mdn/browser-compat-data) 8.1.14 (2026-12-17), [Baseline](https://web.dev/baseline)
- [CSS Color Adjust](https://drafts.csswg.org/css-color-adjust-1/), [CSS Contain 2](https://drafts.csswg.org/css-contain-2/), [CSS Fonts 4](https://drafts.csswg.org/css-fonts-4/), [CSS Sizing 3](https://drafts.csswg.org/css-sizing-3/) (drafts)
- Modern Web Guidance: [overview](https://developer.chrome.com/docs/modern-web-guidance), [color](https://developer.chrome.com/docs/modern-web-guidance/guides/visual-design/color), [forms](https://developer.chrome.com/docs/modern-web-guidance/guides/forms/forms), [layout](https://developer.chrome.com/docs/modern-web-guidance/guides/css/css-layout), [tables](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-atoms/responsive-table), [text scale](https://developer.chrome.com/docs/modern-web-guidance/guides/accessibility/respect-os-text-scale), [autofill](https://developer.chrome.com/docs/modern-web-guidance/guides/forms/autofill-highlight-inputs) (search summary)
- [Overscroll](https://developer.chrome.com/blog/overscroll-behavior), [edge-to-edge](https://developer.chrome.com/docs/css-ui/edge-to-edge) (2025-02-28), [Auto Dark Theme](https://developer.chrome.com/blog/auto-dark-theme) (Chrome 96), [focusable scrollers](https://developer.chrome.com/blog/keyboard-focusable-scrollers), release notes [132](https://developer.chrome.com/release-notes/132) and [154](https://developer.chrome.com/release-notes/154)
- [Timer throttling](https://developer.chrome.com/blog/timer-throttling-in-chrome-88), [freezing](https://developer.chrome.com/blog/freezing-on-energy-saver) (2025-01-20), [memory saver](https://developer.chrome.com/blog/memory-and-energy-saver-mode), [Edge sleeping tabs](https://blogs.windows.com/msedgedev/2026/12/16/edge-makes-the-most-of-your-memory-with-improved-sleeping-tabs/) (2026-12-16), [timeout policy](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-policies/sleepingtabstimeout)
- [Web Vitals](https://web.dev/articles/vitals) (2024-10-31), [INP](https://web.dev/articles/inp) (2025-09-02), [soft navigations](https://web.dev/blog/crux-experimental-soft-navs) (2026-10-13, search summary), [DOM size](https://web.dev/articles/dom-size-and-interactivity)
- [Fluent scrollbars](https://chromestatus.com/feature/5693137379917824), [100vw](https://www.bram.us/2026/01/15/100vw-horizontal-overflow-no-more/) (2026-01-15), [text on Windows](https://blogs.windows.com/msedgedev/2025/01/30/better-text-contrast-for-all-chromium-based-browsers-on-windows/) (2025-01-30), [Segoe UI](https://learn.microsoft.com/en-us/typography/font-list/segoe-ui), [date input](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/date)
- [WebAIM survey 11](https://webaim.org/projects/screenreadersurvey11/) (1,780 answers, not a controlled sample), [UI Automation](https://developer.chrome.com/blog/windows-uia-support-update) (2025-08-14, search summary)
- [Install criteria](https://web.dev/articles/install-criteria), [local network access](https://developer.chrome.com/blog/local-network-access) (2025-06-09, updated 2025-09-29), [HTTPS by default](https://blog.google/security/https-by-defau/) (search summary)
- [Playwright `emulateMedia`](https://playwright.dev/docs/api/class-page), [Lighthouse](https://developer.chrome.com/docs/lighthouse/overview), [DevTools emulation](https://developer.chrome.com/docs/devtools/rendering/emulate-css)
