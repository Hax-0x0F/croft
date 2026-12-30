# The screen test

## WebKit runs a due timer before a waiting message

When the main thread stays busy past a `setTimeout`, WebKit runs the timer before a `MessageChannel` message that was
posted earlier. Chromium and Firefox run the message first. React draws an update that comes after an `await` or from
a timer through such a message. So in WebKit a fixed pause in `/a11y.html` can end with the screen not yet drawn,
however long ago the press was.

A step therefore waits for the thing it needs, with an upper limit, and does not trust a pause. A new state does the
same.

- Evidence: in headless WebKit of Playwright 1.66.1 on macOS, a message was posted, a 250 ms timer set and the thread
  blocked for 300 ms. The timer ran first in 5 of 5 tries, and the message first in Chromium and Firefox. With a task
  of 400 ms queued at the press, the state `klucz, kopiowanie odmówione` failed in 4 of 4 layouts in WebKit with the
  message CI had printed for one layout on commit dc34978, and passed in the other two engines.
- Confidence: confirmed for the order (2026-12-24). That a busy spell of this kind caused the CI failure on Linux is
  likely: the log does not say what kept the message.

## WebKit resolves a relative address against the page that presses

`/a11y.html` presses a button of a frame from the page around it. When that press runs `location.assign`,
`location.replace` or `location.href =` with a relative address, such as `#/sign-in`, WebKit resolves the address
against `/a11y.html`, and the frame loads the test page in place of its own screen. Chromium and Firefox stay on the
address of the frame. A press inside the page stays there in all three, so people are not affected.

So a demo or a state does not give these calls a relative address in code that a press runs. It uses `go` of
`demo/shared.ts`, which sets `location.hash`, or an absolute address made from `location.href`, as `demo/soc/data.ts`
does.

- Evidence: CI run 52182104972 on commit 2b5c474: the four states of „To nie ja” failed in WebKit in all 16 layouts
  with `Brakuje: .croft-gate`, and passed in Chromium and Firefox. In headless WebKit of Playwright 1.66.1 on macOS
  they failed again, and passed with `location.hash` in place of `location.assign`. A press inside the page worked in
  10 of 10 variants, by a real click and by script, in a frame and without one. A button in a frame, pressed by a
  script of the outer page, was tried with each call in the three engines: only WebKit left the address of the frame,
  and not with `location.hash` or an absolute address.
- Confidence: confirmed (2026-12-27)

## The engine does not refuse a copy for the test

A press made by script is not one of a person, yet headless WebKit and Firefox accept `navigator.clipboard.writeText`
after it. Chromium rejects it. A state that needs a refused copy has to make up the clipboard of the frame. Should
that stand-in be lost, WebKit copies, and the test misses the refusal.

- Evidence: `writeText` after `button.click()` in a frame, Playwright 1.66.1 on macOS: resolved in WebKit and Firefox,
  `NotAllowedError` in Chromium. The stand-in was still there in 40 of 40 rounds of memory churn in each engine.
- Confidence: confirmed (2026-12-24)

## Chromium stops forcing colours after a change of the route

With `forcedColors: 'active'`, a page that goes on to another route after `#` is painted in its own colours again, and
so is a screenshot of the full page. The media query still matches, so a check of the query alone passes. A look at
forced colours takes a new page for each screen and a window as tall as it needs. WebKit matches the query or not and
forces no colour.

- Evidence: headless Chromium of Playwright 1.66.1 on macOS. After `goto` to another route the sidebar computed to its
  own `rgb(208, 221, 227)` with the query matching, and to white in a new page. A `fullPage` screenshot of a new page
  showed the page's colours. `tests/modes.mjs` opens a new page for each screen.
- Confidence: confirmed (2026-12-24)

## Chromium can be given the insets of a phone

No engine of Playwright has a sensor housing, so `env(safe-area-inset-*)` is zero in all of them. Chromium takes other
values over the DevTools protocol. `/a11y.html` cannot send that, so it sets `--safe-left` and `--safe-right`, which
`croft.css` fills from `env()`.

- Evidence: `Emulation.setSafeAreaInsetsOverride` on a CDP session in headless Chromium of Playwright 1.66.1 moved
  what `env()` gives to 59 px, and the sidebar with it (`tests/modes.mjs`). Not compared with a real iPhone.
- Confidence: confirmed for Chromium (2026-12-24)

## A state that ends by itself was looked for too late

A demo that pretends to work shows its state for 0.9 to 2.5 s. `/a11y.html` pressed, paused 250 ms and only then began
to look, every 50 ms. On a loaded machine the first look could come when the state was over. So `during` watches the
page with a `MutationObserver` from before the press, and does not depend on when the test has its next turn.

axe and the measuring need a state for longer than it lasts. `wysyłanie`, `pobieranie w toku` and `wczytywanie` were
over before they were measured, also without load, and nothing said so. For these, and for the two states with a copy
mark, `holds` keeps the frame from setting the demo's timer of that length, as with a server that has not answered. The
step fails when the state is gone after the measuring. A demo that changes its delay has to change the number in its
step. The other short states are not held: their steps check what happens, and the layout is measured after them.

- Evidence: a 1.5 s busy loop in the frame at each press, Playwright 1.66.1 on macOS, in Chromium, Firefox and WebKit.
  Before the change `wysyłanie` and `test udany` failed with the messages of CI run 51681710148, and so did
  `pobieranie w toku`, `nieudane wysłanie` and `nieudana zmiana w prawej kolumnie`. Without the loop, the three states
  above were gone when measured.
- Confidence: confirmed that a busy spell gives these messages (2026-12-25). That one caused them on Linux is likely:
  the log does not say what kept the test.

## Firefox twice stopped giving its page in CI, and the cause is unknown

A part of the test in Firefox stopped in two CI runs, and Chromium and WebKit passed on both commits. In run
51690568995 on commit b81ea24 the runner waited for `#sum` for 30 s, and the error named no layout. In run 52674599446
on commit f7b1be4, which does not touch the state named, part 3 of 4 did not answer for 30 s after 242 of 314 layouts,
at `części: ostatnia i dokładna liczba`, dark, 1200 px. The page was open and had no errors. 944 layouts of the other
three parts ran in 1216 s with no finding.

Memory may be the cause, but nothing shows that it was. One page drew every layout of a part, and in one whole part the
processes of a single Firefox grew from 2.2 GB to a peak of 4.3 GB, then stayed near 3.5 GB. CI ran four such parts at
once on a runner with 16 GB. The sizes are sums of resident memory on macOS, which counts shared pages more than once,
so Linux may differ a lot.

Since 2026-12-30 one browser draws at most 100 layouts, and as many browsers run at once as before. The runner prints a
line for each finished or stopped part with the free memory of the machine, and on Linux the resident memory of that
browser. A stopped part also says how long its browser lived. It is not tried again. So the next stop says whether
memory was short. That smaller parts keep Firefox from stopping is a hypothesis.

- Evidence: the logs of the two CI runs. `ps` every 15 s over the browser and its children during part 1 of 4, on
  macOS. The runner's size is from GitHub's [reference of hosted runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners)
  (read 2026-12-25): 4 CPUs and 16 GB for `ubuntu-latest` in a public repository. The stop did not come back on macOS
  in about 1200 layouts of headless Firefox, also with a busy machine (2026-12-25).
- Confidence: confirmed for the two failures. The cause is unknown.

## Firefox reports an address of the page when a frame leaves the history

The second log listed 13 equal addresses of the test page. They do not say that the page was loaded again. When a frame
that added an entry to the history is removed, by a new `#` or by `pushState`, Playwright's Firefox reports
`framenavigated` for the top frame, with the same address and in the same document. `/a11y.html` removes its frame
after each layout. Nothing shows that this can stop the page, and nothing shows that it cannot.

- Evidence: headless Firefox and Chromium of Playwright 1.66.1 on macOS, a page with one frame. Removing it after
  `location.hash` or `pushState` gave one event in Firefox and none in Chromium. Removing it after nothing,
  `replaceState` or `location.replace` gave none. The load event came once and a mark on `window` stayed. In
  `/a11y.html`, the state `wczytywanie` of `/soc.html#/` gave more addresses and no request for the top page, and
  `performance.timeOrigin` stayed the same. The 12 addresses of CI after the first were not matched to layouts.
- Confidence: confirmed (2026-12-30)
