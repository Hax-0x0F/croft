# 0003: WCAG 2.2 AA is the floor

- Status: accepted
- Date: 2026-12-22

## Context

The owner proposed WCAG as a guide. Most of its criteria can be built into components once, so that every app
gets them.

## Decision

- The library aims at WCAG 2.2 level AA in the light and the dark theme.
- `pnpm check` computes the contrast of every colour pair, and `defineBrand` refuses an unreadable accent.
- `/a11y.html` runs axe on every demo screen at 1200 and 390 px, and checks sideways scrolling and stacking.
  `scripts/check.sh` runs it in headless Chromium, and CI in Chromium, Firefox and WebKit. A finding fails the check.
- Motion stops when the system asks for less of it.

## Consequences

- This is not a claim of conformance. Automatic checks find a part of the problems, and nobody has yet gone
  through the screens with a screen reader, with the keyboard alone or at 400 % zoom.
- The WebKit that CI uses is not Safari. Safari and phones are still checked by a person.
- Some choices are ruled out, for example a message that disappears by itself.
