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
