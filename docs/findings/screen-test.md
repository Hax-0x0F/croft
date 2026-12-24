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
