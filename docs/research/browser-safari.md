# What a design language for panels must know about Safari

Report of a research agent, dated 2026-12-22. It covers Safari on macOS, iPadOS and iOS, and web apps added to the Dock or Home Screen. No browser was opened: the defects come from reading the code next to release notes, WebKit bugs and WebKit source. Line numbers are from the working tree of that evening, which another agent was editing, so search for the selector.

Marks:
- **[S]**: source read on 2026-12-22, listed at the end
- **[P]**: seen in this repo
- **[J]**: my conclusion
- **[H]**: hypothesis, not checked

**Conclusion:** in Safari 27.3 the CSS that Croft uses works, with one missing animation. The gaps are in behavior: a click gives a row no focus, Safari may darken a panel set to light, and an iPhone on its side hides the menu. In Safari 26 and older one rule broke tables with links. The row links, the focus on click and the sideways iPhone were fixed on 2026-12-24.

## 1. What to change, by value

| # | Kind | What and why | Where | Effort |
|---|---|---|---|---|
| 1 | **Defect** in Safari 26.6 and older | **Fixed 2026-12-24.** One row link covers the whole screen area. `position: relative` on `tr` works only from 27.0, so each link's `::after` stretches over the page and takes the clicks (section 3) | `src/croft.css:210`, `:211` | 1 hour |
| 2 | **Defect** | **Fixed 2026-12-24.** After a click on a queue row the arrow keys do nothing. Safari on the Mac gives a clicked button no focus, and the key handler needs focus inside the list | `src/work.tsx:171`, `:149` | 1 hour |
| 3 | **Defect**, likely, from 27.3 | A person with a dark system who sets Croft to light can get a panel darkened by Safari. Apple names `light only` as the way out, and Croft says only `light` | `src/tokens.css:3`, page templates, README | 1 hour |
| 4 | **Defect** | **Fixed 2026-12-24.** On an iPhone held sideways the desktop layout starts, and the sidebar lies under the sensor housing. Croft uses the bottom inset only | `.croft-shell`, `.croft-side`, `.croft-corner`, `.croft-panel` | hours |
| 5 | **Defect** | The search field has 15 px text on a touch screen, so Safari zooms the page by about 7 % on focus. `.croft-input` is already right | `src/croft.css:356`, next to `:245` | minutes |
| 6 | **Defect**, likely | VoiceOver does not read "Undo" messages. `Toast`, `Message` and `Loading` appear together with their text, and WebKit reads only an `alert` in that case | `src/work.tsx:202`, `src/content.tsx:119`, `:152` | half a day |
| 7 | **Defect** against our own rule | HIG says 44 px for buttons on touch. Close buttons are 32 px and menu items 34 px | `src/croft.css:328`, `:278` | minutes |
| 8 | **Defect**, small | VoiceOver does not call the notices a list, because `list-style: none` removes that meaning | `src/shell.tsx:157` | minutes |
| 9 | Idea | Say in the checklist how to test the keyboard in Safari: Tab skips links unless a setting is on | HIG "WCAG 2.2 AA", step 1 | minutes |
| 10 | Idea | Run the demos in Playwright WebKit in CI, and check by hand in real Safari before a release | `scripts/check.sh`, README | 1 to 2 days |

Suggested fixes [J]:
- **1:** put `position: relative` on the first cell and let the link cover only that cell, or make the row click with a handler as `DataGrid` does. If Croft supports only Safari 27 and newer, write that in the README instead.
- **2:** in the row's `onClick`, also call `focus({ preventScroll: true })` on its `[data-key]` button. Do not count on `tabindex`: reports about it differ [S: 22261, 332753].
- **3:** `color-scheme: light only` under `[data-theme="light"]`. For a root without `data-theme`, use `light dark` and the dark tokens in a media query. This is also item 6 of [the Chrome report](browser-chrome.md).
- **4:** `max(var(--s-3), env(safe-area-inset-left))` on the side that touches the edge, and the same on the right. The width of the icon sidebar must grow by the inset.
- **6:** keep one empty `role="status"` in `CroftProvider` from the start, and write the text into it. The visible message then needs no role.
- **8:** `role="list"` on the `ul`. WebKit names this as the way to override its rule [S: 170179].

## 2. Versions

| Version | Date | What matters here |
|---|---|---|
| 18.4 | 2025-03 | `::details-content` |
| 26.0 | 2025-09-15 | new look with floating toolbars, `theme-color` no longer used in the browser, every site can be a web app on iOS |
| 26.2 | 2025-12-12 | `scrollbar-color`, `accent-color` keeps contrast |
| 27.0 | 2026-09-14 | `position: relative` on `tr`, scroll anchoring, customizable `select`, `ariaNotify` |
| 27.1 | 2026-10-23 | iPhone Duo, a folding phone |
| **27.3** | 2026-12-14 | Adaptive Dark Mode, Vertical Tabs, unprefixed `user-select`, `interactive-widget`, `closedby`, Temporal |
| 27.4 beta | 2026-12-15 | nothing for panels in the notes |

[S: release notes, BCD]. Safari 27.3 also runs on macOS 26 and Sequoia. An iPhone that stays on iOS 26 keeps Safari 26 [J].

## 3. What Croft uses, and how Safari differs

Versions come from MDN's compatibility data 8.1.14 [S: BCD].

| Feature in `src/` | Safari from | In older or current Safari |
|---|---|---|
| `@layer`, `:has()`, container queries, `inert`, `dvh`, `color-mix()` | 15.4 to 16.2 | works |
| `@starting-style` | 17.5 | works |
| `text-wrap: balance` | 17.5 | works |
| `::details-content` | 18.4 | older: "more" opens at once |
| `interpolate-size` | **not in 27.3**, only in preview builds | "more" opens at once, and only the fade stays |
| `position: relative` on `tr` | **27.0** | older: see below |
| `user-select` | 27.3, prefixed before | works, Croft writes both |
| `system-ui`, `ui-monospace` | 11 and 13.1 | works, and gives the fonts of the system |
| `prefers-contrast` | 14.1 | not used in Croft |
| `prefers-reduced-transparency` | never | not needed: Croft has no see-through surfaces except the backdrop |

**Row links.** Before 27.0 a table row was no reference box for absolute children [S: 240961, release notes 27.0]. The next box up is the main area or the shell. The overlay of the last row then lies on top of the others and of the page content [J]. Tables narrower than 560 px are safe, because their rows are a grid there [P]. Since 2026-12-25 a wider table no longer needs a row that holds: each cell holds its part of the link, and the screen test takes the rule of the row away (`src/croft.css`, `src/content.tsx`, `a11y.html`). Not seen in a real Safari 26.

## 4. Behavior that changes a design

**Focus on click.** Safari on the Mac does not focus a button or link that is clicked. WebKit closed the request as "won't fix", and calls it an active discussion in April 2026 [S: 22261, 312692]. In December 2026 it still adds exceptions for single sites [S: 332753]. Three rules follow [J]:
- Never read `document.activeElement` to learn what was clicked. `Shell` already keeps the button itself [P].
- Move focus with code when the next key press matters.
- From 27.0 such a focus after a click no longer shows the keyboard outline [S: release notes].

**Tab.** By default Tab goes to fields and lists, and Option-Tab goes to every item, links too. A setting under Advanced swaps the two. Keyboard navigation in the system settings adds buttons [S: Apple Support]. The page cannot change this.

**Zoom on focus.** On iOS, Safari 27.3 scales the page by 16 divided by the font size [S: source at the 27.3 tag]. For 15 px this is 1.07, enough for a sideways scroll. WebKit stopped zooms under 10 % on 2026-11-13, after the 27.3 code [S: 331340]. Fields of 16 px stay the safe rule.

**Edges and toolbars.**
- `viewport-fit=cover` turns off the automatic side margins, so the page must add them [S: iPhone X]. All demo pages set it [P].
- Since 26 the browser takes the color around its toolbar from fixed or sticky elements at the edge, not from `theme-color` [S: 301756, BCD]. The phone menu has a solid background, which is what this needs [P].
- `theme-color` still counts in installed web apps [S: BCD]. Croft sets none [P].
- The top corner may lie under the status bar in a Home Screen web app [H].
- Older Safari 26 had several bugs with fixed bars and the keyboard. Some reports go on [S: 297779].

**Window sizes.** Vertical Tabs take width from the page, so more Mac windows will fall under Croft's limits of 1160 and 1100 px [J]. iPhone Duo gives 382 to 951 px of width. Its outer screen held sideways is only 368 px high [S: 27.1]. A queue has little room there: 60 px go to the menu and 64 px to the title [P].

**Dark mode.** Adaptive Dark Mode is off until the person turns it on. It leaves a page alone that says `light dark`, or that is already dark. It changes a light page, and the page cannot detect it. Apple asks sites to declare the scheme in the HTML or CSS and not to add it later with JavaScript [S: Adaptive Dark Mode]. Croft adds the dark theme with JavaScript [P]. Until then its CSS follows the system (2026-12-24).

**Fields.**
- Safari paints an autofilled field pale yellow with black text, also in the dark theme, and marks this `!important` [S: source, 250896]. An inset shadow and `-webkit-text-fill-color` may cover it [H].
- `TextField` cannot pass `autocomplete`, so Safari must guess what to fill in [P].
- Safari has a customizable `select` from 27.0. Croft's own list works in older versions too, so keep it [J].
- Croft has no date field yet. A native one on iOS brings blue text and its own fill, so it needs styling [S: source].

**Scrolling.** From 27.0 Safari keeps the place when content appears above [S: 27.0]. This supports the rule "a queue does not move under your hand", but older versions do not have it. `overscroll-behavior` works from 16, only in a box that can scroll [S: BCD].

**Pinch on the map.** On the Mac a trackpad pinch arrives as `wheel` with `ctrlKey` from Safari 15, and `preventDefault()` stops the page zoom [S: 225788, 145214, BCD]. `MapCanvas` does both, so it needs no Safari gesture events [P]. Fingers on a touch screen go through pointer events, and `touch-action: none` works from iOS 13 [S: BCD]. A trackpad on an iPad is unclear: the data says no and a WebKit comment suggests yes [H].

## 5. Accessibility

- **Lists:** WebKit drops the list role when no marker is visible, on purpose. Lists inside `nav` keep it [S: 134187, source].
- **Messages:** the 27.3 source says that alerts speak when they are added, "unlike all other live regions" [S: source]. I did not confirm that this part is on in the shipped build, so item 6 is "likely". `ariaNotify` from 27.0 is another way, but not a replacement for older versions.
- **Tables shown as a grid:** older Safari lost the table meaning. WebKit fixed this in 2023 [S: 257458, 258439]. The narrow layout of `DataTable` depends on that fix [P]. Nobody retested iOS in the bug.
- **Hidden text:** 27.3 changed how text hidden with `clip` is exposed [S: release notes]. `.croft-only` uses `clip-path`, so listen to it once [H].
- **Contrast:** Apple asks for WCAG AA, or for a stronger scheme under Increase Contrast when the default falls short [S: Apple HIG]. Croft meets AA by default, so `prefers-contrast` is an extra [J].
- **Text size:** Apple suggests 17 px on iOS and 13 px on the Mac, with minimums of 11 and 10 [S: Apple HIG]. Croft's 13 to 15 px fit. Web text follows Dynamic Type only through `font: -apple-system-body`, which brings bugs [S: 260880]. I would rely on page zoom [J].
- **Targets:** Apple gives 44 pt as the default on iOS and 28 pt as the minimum [S: Apple HIG]. The 32 px buttons pass Apple's minimum, but not our rule.
- **Motion:** Apple suggests a fade in place of movement [S: Apple HIG]. Croft removes both, which is stricter.

## 6. Apple's guidance that fits panels

Apple's Human Interface Guidelines have no chapter on web pages. "Web views" is about apps that show web content [S: Apple HIG]. WebKit's advice comes from its blog:
- Do not detect devices. Build layouts that work at every width [S: 27.1].
- Every site can become a web app, with no manifest. A manifest and icons improve it [S: 26.0].
- Declare color schemes early [S: Adaptive Dark Mode].

A web app has no browser Back button, so `Page back` matters there [J]. The number of notices could go on its icon with `setAppBadge`, from 16.4 on iOS and 17 on the Mac [S: BCD].

## 7. Storage, background and tools

- **Seven days:** Safari deletes storage written by scripts after 7 days of use without a visit to the site. Installed web apps are exempt, and their data is separate from Safari [S: Tracking Prevention]. Losing the sidebar choice does no harm. A draft or an important setting belongs on the server [J].
- **Private windows:** each tab has its own storage, and it goes away with the tab [S: Private Browsing 2.0]. `useStored` survives this [P].
- **Background:** timers slow down on the Mac, and iOS suspends whole tabs [S: power usage]. A panel must refresh and show the age of its data when it comes back. The Chrome report has the same idea as item 4.
- **Playwright WebKit:** it follows WebKit's main branch, often ahead of Safari. It cannot drive real Safari. Linux is the cheap way, and a Mac is the closest [S: Playwright]. It shows layout errors, not fonts, toolbars, focus settings or VoiceOver [J]. The newest build would also have missed item 1.
- **Real Safari:** `safaridriver --enable` once, then WebDriver [S: Apple WebDriver]. From 27.0 Safari also has an MCP server for agents [S: 27.0].

## 8. Not verified

- Nothing was seen in a browser. Check items 1 to 8 on a device first, 6 and 8 with VoiceOver.
- How Adaptive Dark Mode treats a page with `color-scheme: light`. Apple names only `light dark` and `light only`.
- Whether the newer zoom rule is in 27.4, and whether an iPad with a trackpad counts as a touch screen for item 5.
- Whether the Mac toolbar takes the color of the sticky sidebar.
- The Tab setting: the Apple page has no version number, and I read it through a search summary.

## Sources

All read on 2026-12-22. Pages marked * only through a summary.

- Safari release notes 18.0 to 27.4 beta, Apple: https://developer.apple.com/documentation/safari-release-notes
- [27.0](https://webkit.org/blog/18325/webkit-features-for-safari-27-0/), [27.1](https://webkit.org/blog/18486/webkit-features-for-safari-27-1/) (2026-10-23), [27.3](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/) (2026-12-14) and [26.0](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/), WebKit blog
- [Adaptive Dark Mode](https://webkit.org/blog/18541/introducing-adaptive-dark-mode/), WebKit blog, 2026-11-03
- [iPhone X](https://webkit.org/blog/7929/designing-websites-for-iphone-x/)*, [power usage](https://webkit.org/blog/8970/how-web-content-can-affect-power-usage/)*, [Private Browsing 2.0](https://webkit.org/blog/15697/)*, WebKit blog
- [Tracking Prevention in WebKit](https://webkit.org/tracking-prevention/)
- WebKit bugs, `https://bugs.webkit.org/show_bug.cgi?id=` and the number: 22261, 134187, 145214*, 170179, 225788, 240961, 250896, 257458, 258439, 260880*, 297779, 301756, 312692, 331340 (commit 326601@main), 332753
- WebKit source at tag `WebKit-7626.1.17.10.8`, the newest 7626.1.17 tag, which matches Safari 27.3 (20626.1.17): `WKWebViewIOS.mm`, `html.css`, `AXLiveRegionManager.cpp`, `AccessibilityNodeObject.cpp`
- BCD: `@mdn/browser-compat-data` 8.1.14, 2026-12-17
- Apple HIG: [accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [web views](https://developer.apple.com/design/human-interface-guidelines/web-views), [typography](https://developer.apple.com/design/human-interface-guidelines/typography)
- [Safari shortcuts](https://support.apple.com/guide/safari/keyboard-shortcuts-and-gestures-cpsh003/mac)*, Apple Support
- [Apple WebDriver](https://developer.apple.com/documentation/webkit/testing-with-webdriver-in-safari), [Playwright browsers](https://playwright.dev/docs/browsers)
