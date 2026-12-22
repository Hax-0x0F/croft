# 0001: A library that holds the rules

- Status: accepted
- Date: 2026-12-22

## Context

Panels built with coding agents came out different each time, too dense or too wordy. In native apps most of the
consistency comes from a ready set of components, and the guidelines only explain it. On the web a model makes the
same decisions again in every project. An older panel also showed that a list of bans does not help: every
element ended up with the same weight.

## Decision

- Croft is three things that belong together: written rules (`HIG.md`), a React library, and checks.
- Components take no `className` and no `style`. An app brings content, a logo and an accent colour.
- A rule goes into types if the compiler can hold it, then into a check, and only then into prose.
- Behaviour such as focus and keyboard use comes from Base UI.
- Existing panels are reference points. They change only when their owner decides to adopt Croft.

## Consequences

- A new app starts finished, and apps look alike on purpose.
- A missing component is added here, not in the app, which is slower for the first app that needs it.
- Projects that are not in React can use the rules but not the library.
- Revisit this if two apps need the same exception.
