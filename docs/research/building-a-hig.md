# How to build your own HIG for web panels

This is the translated report of a research agent, dated 2026-12-22. Most pages were read through a summarizing tool or as abstracts where the report says so, and the rules it judges are those of the library's first version.

> Subagent report, verbatim. It judged the first version of the library, so some of the remarks are already in place. [HIG.md](../../HIG.md) describes the current state.

**Conclusion:** do not start with more limits. Build the HIG around screen types, with a model screen for each. The library and the lint guard the rest. The current rules fit plain settings and lists well. They will block the robot map and the alert queue, though, and the NAS panel navigation does not fit in them.

Marks: **[S]** source, **[P]** project files, **[J]** my conclusion or threshold.

## 1. Structure and writing order

Design systems divide in a similar way:
- **Apple:** Getting started (including principles), Foundations, Patterns, Components, Inputs, Technologies [S: https://developer.apple.com/tutorials/data/index/design--human-interface-guidelines].
- **GNOME:** principles, guidelines, patterns, resources and reference data [S: https://developer.gnome.org/hig/].
- **GOV.UK:** a pattern solves a specific user task or page type [S: https://design-system.service.gov.uk/patterns/].

| Order [J] | Part | What it settles |
|---|---|---|
| 1 | Tasks and context | Who, on what, for how long, what is irreversible |
| 2 | 5–7 principles | What wins in a conflict, for example "true state before fast state" |
| 3 | Screen types | Layout, density, place of actions, behavior on a phone |
| 4 | Patterns | Device command, dangerous operation, filtering, triage, no data |
| 5 | Foundations | Typography, color, spacing, 2–3 densities |
| 6 | Components | API, states, when not to use |
| 7 | Content | Names, states, errors, units |
| 8 | Evidence | For each rule: source, test, exceptions, date |

**What to let into the system:** GOV.UK requires that a proposal be useful and unique, and before publication also usable, consistent and versatile [S: <https://design-system.service.gov.uk/community/contribution-criteria/>]. The version for one person [J]: an element gets in when two panels need it or one does not work without it, and when it has passed a task test.

## 2. Universal rules and screen-dependent rules

**Universal [J, unless a source is given]:**
- a state has a word and a shape, not only a color.
- the age of the data is visible.
- a command shows its effect, not the mere sending.
- a pointer target is at least 24×24 CSS px, with exceptions [S: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html].
- undo is better than confirmation [S: https://developer.gnome.org/hig/patterns/feedback/dialogs.html].

**Screen-dependent:** number of columns, row height, number of actions, navigation, refreshing, content width.

| Current rule | Decision | Why |
|---|---|---|
| Max. 5 places | **Change:** 5 in the bottom bar, more in a grouped side panel | Material: 3–5 in a bar [S: https://developer.android.com/develop/ui/compose/components/navigation-bar]. GNOME: with more, a side panel [S: https://developer.gnome.org/hig/patterns/nav/view-switchers.html]. The NAS panel has 8 pages [P] |
| Max. 5 columns | **Change:** 5 by default in a plain list, no limit in a separate data grid | Carbon gives no limit [S: https://carbondesignsystem.com/components/data-table/usage/]. Elastic has a grid for many columns, with column and density selection [S: https://eui.elastic.co/docs/components/data-grid/] |
| Max. 4 segments | **Stays as the default** | I found no evidence for the number 4 |
| One primary action | **Stays as the default.** "Stop" gets a separate role | Fluent: one per layout [S: https://fluent2.microsoft.design/components/web/react/core/button/usage]. Apple: one or two [S: https://developer.apple.com/tutorials/data/design/human-interface-guidelines/buttons.json] |
| No `className` and `style` | **Stays in applications.** Add a controlled place for a map and a chart | Otherwise an agent will work around the library [J] |
| Five screen types | **Extend** with "Live object" and "Work queue". A log stream is a variant of the queue | Map and triage do not fit the current five [J] |
| No cards | **Remove as a ban.** Principle: a frame only for a separate, comparable or floating object | It is not among the README rules. This is a judgment, not a fact [J] |
| Overview starts with a sentence | **Change:** a short state, a sentence only when there is a problem | The robot vacuum panel forbids prose on screen [P] |
| Row: one value or control | **Stays** in settings, not in the queue | [J] |
| `Meter`: 80/95% thresholds | **Remove fixed thresholds**, the application supplies them | A disk, a battery and a filter mean different things [J] |
| `ConfirmButton` only for irreversible actions | **Stays**, plus a "change plan" stage | NN/g: not for routine, typing to confirm only for the most dangerous [S: https://www.nngroup.com/articles/confirmation-dialog/] |

**Gap:** the README says that the single primary action is enforced by types or `ux-check`. They do not enforce it: `Page action` and `Form` can appear together, and the script does not look for that [P].

**Lesson from the robot vacuum panel:** style bans (no shadows, everything square) gave a result that was judged crude. The diagnosis in the project: every element had the same weight [P]. This is one case, but the hint is practical: a rule should say **what to emphasize**, not only what to avoid.

## 3. Test hypotheses

**All thresholds are my judgment**, unless a source is given.

| # | Hypothesis | Panel and measurement | Passed when | If not |
|---|---|---|---|---|
| H1 | State is readable at once | All. A 5 s screenshot, "what is happening and what will you do?" | 4 of 5 people answer well | Change the hierarchy of the overview |
| H2 | The HIG gives repeatability | All. 3 fresh agent sessions, the same brief | The same screen type and primary action 3/3, 0 workarounds | Make the choice of screen type more precise |
| H3 | A model screen works better than bans alone | Robot. 3 trials per variant, blind rating | The model screen wins in 7 of 9 pairs | Improve the model screen, do not add bans |
| H4 | A map needs a separate screen type | Robot, phone. "clean the kitchen and the hallway" | Within 20 s, with no wrong room | Change the room selection or the control panel |
| H5 | The user tells "sent" from "working" | Robot. A 5 s delay and a lost response | Reaction within 0.1 s, progress after 1 s [S: https://www.nngroup.com/articles/response-times-3-important-limits/]. 0 repeated sends | Change the command pattern |
| H6 | More than 5 places does no harm on desktop | NAS. 8 "where will you find it?" tasks, 5 vs 8 items | 8 items: at least 7/8 hits and no worse than 5 | Return to 5 and rebuild the groups |
| H7 | A change plan protects better than a bare "Are you sure?" | NAS. Deleting a share with a wrong object planted | Error detected 5/5, consequences named in the person's own words | Change the content of the plan |
| H8 | 5 columns are not enough in triage | SOC. 20 alerts, 5 vs 8 columns | 8 columns faster by ≥15%, without more errors | Keep 5 and a details panel |
| H9 | A side panel beats a separate page | SOC. 10 alerts in both variants | List position kept 10/10, time shorter by ≥20% | Separate page, keeping the position |
| H10 | The stream does not run away from under your hand | SOC. 50 events/s while reading | 0 changes of selection, the number of new ones is visible | Pause the stream by default |
| H11 | Density does not tire | SOC. 45 min of work, first vs last 10 alerts | Time and errors worse by at most 10% | Change the density or contrast |

**How to test on your own [J]:** first do the tasks yourself, repeat after a break of a few days, then 1 to 5 people from outside.
- One person reveals about 31% of problems on average. NN/g prefers several small rounds to one large one [S: https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/].
- Heuristic evaluation: best with 3 to 5 evaluators, it does not replace user research [S: https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/].
- Survey averages need about 20 to 30 people [S: https://www.nngroup.com/articles/measuring-perceived-usability/]. With a small sample, write down errors and hesitations.

## 4. Three panels [J]

| Panel | Main question | Tasks | First prototype |
|---|---|---|---|
| **Robot vacuum** | What is it doing and do I have to do something? | Clean selected rooms. Stop it or send it back. Understand why it is standing still. Check the last cleaning | **Map during cleaning on a phone**, with delay and loss of connection |
| **NAS** | Is the data safe and what needs action? | Assess the state. Replace a disk. Add a share and access. Find what takes up space. Delete a share | **Deleting a share: plan, confirmation, progress, result**, including partial failure |
| **SOC** | What to deal with now and why? | Pick an alert. Assess the evidence. Narrow the logs. Assign or close with a reason. Mute a noisy rule | **Alert queue with a details panel** |

Prototype the SOC panel first: it challenges the most current rules. Then the map.

**Basis for the SOC panel:**
- Sentinel combines filters, a list and a side panel in which you can change owner, status and severity at once [S: https://learn.microsoft.com/en-us/azure/sentinel/incident-navigate-triage].
- NN/g also prefers a non-modal side panel, because it does not cover the list [S: https://www.nngroup.com/articles/data-tables/].
- ISA recommends bright colors only for abnormal states, with an additional shape and text [S: https://www.isa.org/web/acom/article/the-high-performance-hmi].
- In industry the target is about 1 alarm per 10 min per operator and a split of about 80/15/5% (low/medium/high). The source cautions that other industries must calibrate this [S: https://www.icheme.org/media/17392/lc-0151_21-lead-process-safety-metrics-alarm-rationalisation-final.pdf]. For a SOC it is a starting point, not a norm.

## 5. Enforcement with AI agents

| Layer [J] | What goes there |
|---|---|
| **Types** | Screen type and its allowed slots, a required empty, error and stale state, action role |
| **Lint** | Raw controls, colors, custom CSS, two primary actions, an exception without justification |
| **Browser tests** | Keyboard, contrast, overflow, delay, connection loss, screenshots |
| **Short instruction** | Choice of screen type, task before code, link to the pattern, checking command |
| **Visual review** | Hierarchy, superfluous elements, "does it look finished". A person has the last word |

**Evidence independent of vendors (preprints):**
- Context files generally did not improve agent performance, and cost rose by more than 20%. They are useful for non-standard practices [S: https://arxiv.org/abs/2602.11988]. The study concerns programming tasks, not UI.
- A loop with a critic that looks at screenshots: up to 17.8% better after three rounds [S: https://arxiv.org/abs/2604.05839].

**Claims by vendors and tool authors:**
- Atlassian: "up to 52%" more accurate in selected queries, but only 4.9% overall, without a full method [S: https://www.atlassian.com/blog/ai-at-work/teaching-ai-to-speak-our-design-language].
- A small test (n=9) by the author of his own solution: rules in a file alone 16.4/30, a queried MCP server 26.7/30 [S: https://dev.to/james-coombs/told-vs-known-the-one-variable-that-predicts-ai-design-tool-qualityproductivity-4f17].
- Anthropic: an instruction is not guaranteed to work, so rules without exceptions should go into hooks and tests [S: https://code.claude.com/docs/en/best-practices].

**Recommendation [J]:** no MCP server of our own for now. Types, a catalog of examples and one checking command are enough. Consider MCP when an agent picks wrong components despite the catalog. Compare screenshots in a fixed environment, because rendering depends on the system and hardware [S: https://playwright.dev/docs/test-snapshots].

## 6. Uncertainties and disputes

- **AI as a UI reviewer:** one study gave AI 73 to 77% of problems detected against 57 to 63% for five experts [S: <https://arxiv.org/abs/2507.02306>]. In another, AI critique had a quality of 0.48 against 0.75 for people [S: <https://arxiv.org/html/2407.08850v3>]. They measure different things, so treat AI as a filter, not a judge.
- **People differ too:** in that second study the agreement of the ratings of the critiques was only moderately low (kappa 0.29).
- **Confirmations:** GNOME prefers undo, GOV.UK recommends a confirmation step for serious consequences that are hard to undo [S: https://design-system.service.gov.uk/components/button/]. The two can be reconciled: undo when it is possible, confirmation when it is not.
- **Not read:** the ISA-18.2 and ISA-101 standards (I know them from summaries), the Material 3 page (I used the Android documentation), Splunk (404), the Indeed benchmark (paid). I found no numerical evidence for the effectiveness of gray HMI screens.
- **Method:** I read most pages through a summarizing tool. Check the original before quoting verbatim. Of the scientific papers 2602.11988, 2604.05839 and 2507.02306 I read only the abstracts.
- I did not run the library or the panels. I assessed code and documents. I changed no project files.

**Next step:** a prototype of the SOC queue on test data and a check of H8 to H10. The result will show whether the library needs a separate data grid and a "Work queue" type.
