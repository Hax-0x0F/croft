---
name: croft
description: Use before you build, change, review or move a screen of a web panel in an app that installs the package croft. A screen is a start page, a list, details, a form, settings, a queue, a map or sign-in. Use it also before you write a React component, CSS or a colour for one.
---

# Panels with Croft

Croft is a set of rules (the HIG), a React library and checks. This page is the order of work. The rules and the parts
are in the installed package, and they change with its version, so read them there and not from memory.

The paths start at the folder of the app:

- `node_modules/croft/HIG.md`: the rules. Read all of it before the first screen.
- `node_modules/croft/README.md`: how an app installs and uses the library.
- `node_modules/croft/dist/index.d.ts`: all that the library exports. Each line names the file beside it, whose types
  and comments say what a part takes.

## For each screen

Write the first three down before any code, and give them to the user with the work.

1. **The question** that the screen answers for the person.
2. **The screen type** for that question, from the table of the HIG under "Before you build a screen".
3. **The person:** what they do here, what they need for it, and what you leave out.
4. **The rules** of the HIG that touch this screen, with the pages that it links for forms and for words.
5. **The parts.** Find each in the types of the library. Do not guess a property from memory or from another library.
6. **A part that Croft lacks:** report it, do not build it. The HIG says what the report holds, under "What Croft
   decides and what a project decides". When the person cannot do their task without the part, ask the user first.
7. **The checks:** the type check of the app, and `pnpm exec croft-check` on the folder of its sources. Fix what they
   find.
8. **The look:** open the screen in a browser at 1200 and 390 px, in the light and the dark theme, with each state
   that it has, such as loading, empty and failed. Look at the pictures. Then open it in one more engine: in
   Chromium and in Firefox or WebKit. In both, go from one screen to another and back, and keep the console
   empty: an error there is yours to fix. Say which browsers you used. If you cannot open one, say that nobody
   looked.
9. **What a person checks** is at the end of the HIG, under "WCAG 2.2 AA". Say which of it you or the user did, and
   which nobody did.

## A new app

1. Install the package as the README says under "Use".
2. Run `pnpm exec croft-skill` in the folder of the app, and commit what it makes. Without it, the next agent does
   not find this page. That you have read it here is not enough.
3. Run `pnpm exec croft-check` on the folder of the sources in CI.
4. Build screen by screen.

## A new version of the package

Read `node_modules/croft/docs/changes.md` for what the app has to change, and the HIG again.

## A panel that exists

Read `node_modules/croft/docs/moving.md` first, and write its plan before you change a screen.
