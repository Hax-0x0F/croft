# Roadmap

Direction only. Work items and their state live in the tracker (GitHub issues).

Last reviewed: 2026-12-22

## Goal

A new web panel built by an agent looks and behaves like the others, without anyone restyling it.

Croft is for web panels of any kind: devices, backups, orders, bookings, a home. The HIG says
[what makes a rule](../HIG.md#how-a-rule-gets-in-changes-and-leaves).

## Current themes

In this order, agreed on 2026-12-22. It replaces an order of the same day that put the release first:

1. Finish the look that is being built, and hold it in types where the compiler can.
2. Close the gaps until an ordinary panel can be built without a workaround: forms, then lists and data, then
   situations. New looks are chosen from pictures.
3. Make it usable elsewhere: a version that an app installs, with the HIG and a skill for agents in the package, and
   a small panel to start from.
4. Prove it repeats: three fresh agents build the same ordinary panel from the package alone.

## Non-goals

- Landing pages and marketing sites. They need a character of their own.
- Rules for one trade, such as security monitoring. The SOC demo only tests that a large panel fits.
- A theme builder. A project sets an accent and a logo, nothing more.
- Restyling existing panels before their owner decides to adopt Croft.

## Open decisions

None. The repo is public since 2026-12-22, under MIT ([ADR 0004](adr/0004-mit-licence.md)).
