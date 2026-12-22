# What a HIG for web panels consists of, and what Croft covers

Report of a research agent, dated 2026-12-22. It compares 13 design systems with [HIG.md](../../HIG.md) and `src/` at commit 712db1d, plus the changes that another agent was making that day. The [earlier report](building-a-hig.md) says in what order to build a HIG.

The table shows one day. The current state is in issue 48, which has an issue for each gap.

Marks: **[S]** source, listed at the end. **[J]** my conclusion.

## 1. What a sensible HIG consists of

A HIG settles what a person should not have to learn twice. It leaves open what only the project knows. [J]

| Layer | What it settles | Where the systems differ [S] |
|---|---|---|
| Purpose and principles | For whom, and what wins in a conflict | Helios and Saga write principles for the system itself, Pajamas for the product |
| Foundations | Color, type, spacing, density, motion | Everyone has it. Atlassian and Fluent 2 have little else besides components |
| Frame and screen types | Menu, page width, which kind of screen answers which question | Ant Design, Saga and Cloudscape have page templates. Carbon and Primer mostly do not |
| Situations | What happens when: saving, failing, waiting, deleting, no permission | Most call this "patterns". Primer splits what the person does (edit, delete) from how a layout solves it |
| Components | Parts, their states, when not to use them | Everyone has it, and it is usually the largest part |
| Words and formats | Names of actions, errors, time, numbers | PatternFly and Pajamas have a section, Primer and Atlassian put it in foundations |
| Accessibility and devices | The floor, keyboard, phone, browsers | A section, or a part of each component page. Only Ant Design was seen to cover an old browser |
| Process and enforcement | Who may change a rule, how, and what checks it | GOV.UK is the most open about it. Most rely on reading, a few add lint rules |

**What good guidelines leave to the project on purpose:**

- **Who the people are and what they do.** Pajamas gives this to the product teams in writing. GOV.UK warns against panels that only show database rows with buttons. [S]
- **What is serious.** Carbon lets each product define its levels. EUI gives six general levels and expects other words for them. [S]
- **Which numbers matter.** Cloudscape describes the parts of an overview and leaves the choice to data about the users. [S]
- **A part that only one product needs.** Primer and Pajamas allow it, if it is accessible and fits. [S]
- **How fresh data must be.** Cloudscape lets the use and the API decide. The way to show the age is fixed. [S]
- **A small part of the look.** Cloudscape opens some colors, type and corners, and nothing else. [S]

Croft leaves less open than any of them: an accent, a logo and the content. That suits panels built by agents, but HIG.md does not yet say what a project decides itself. [J]

**The earlier report** holds up, with two gaps. Its table of parts has no layer for accessibility and none for process. It also puts situations under one line, "patterns", and that is where most of the work is.

## 2. The answer

**Is there a HIG made for web panels?** Yes, but most serve the products of one company. Ant Design is meant for any enterprise product, but it is looser, and many of its page patterns are marked as research. Cloudscape (cloud consoles) and PatternFly (enterprise consoles) are the closest in purpose. I found none that covers a home, a device and a backup alike.

**The best three to compare with:**

1. **Cloudscape.** The closest in purpose. It has tables that say when to use which solution, and every page exists as Markdown.
2. **Pajamas.** The best on settings, messages and saving. It gives reasons and marks what is unfinished.
3. **Primer.** The best on editing, deleting and partial failure, with a do and a don't for each rule.

PatternFly is closer in purpose than Pajamas and Primer, but has 12 patterns, and its pages for failed and forbidden screens describe components more than rules.

**The biggest gaps in Croft, by value for ordinary panels** [J]:

1. how old the data is, and a lost connection
2. a page or a part that failed to load
3. when a change is saved, and leaving with unsaved changes
4. work that takes minutes
5. what a person may not do, and why
6. where a thing is edited
7. fields that ordinary forms need
8. one format for time, numbers and units
9. the view of a list kept in its address
10. three kinds of empty list

Items 1 to 6 and 8 were already planned, except for the warning about unsaved changes. New here: that warning, form fields, the address, empty lists, and further down copying, secret values, words for actions, history and repeating times.

**What Croft has and I did not find in the others** [J]:

- each rule says whether types, a test or a person holds it, and many mistakes do not compile
- a command to a device shows its effect, not that it was sent
- a queue that does not move under the hand, with new entries behind a button
- an overview that opens with a sentence about the worst problem
- explanations only in the help column, never on the screen

## 3. Where the others disagree

| Question | One side [S] | Other side [S] | Croft today |
|---|---|---|---|
| Save button before any change | Saga: disabled | Primer, Cloudscape: always enabled | enabled |
| Saving by itself | Primer: only switches and similar controls. Saga: also names, if the effect is small | Pajamas: each field of a long form, but not whole forms | no rule |
| No permission | Carbon, Helios: hide the action | Cloudscape, Pajamas: show it and say why | no rule |
| Disabled controls | Helios: avoid them | Cloudscape, Carbon: use them, with a reason | allowed, without a reason |
| Deleting from a list | Primer: undo where possible | Cloudscape: always at least a simple confirmation | undo first |
| Short message with a button | Pajamas: never, use an inline message | Carbon: yes, if it stays until closed | yes, it stays |
| Time | Cloudscape: relative in most cases | Ant Design: relative for one day, then the date | no rule |
| Density | Cloudscape: the person chooses | Shopify: one density within a page | one density everywhere |
| Wait before a progress bar | Fluent 2: a spinner for up to 3 s | Cloudscape: a spinner for up to 10 s | no rule |

## 4. Coverage by layer

A topic is **out of scope** when fewer than two kinds of panel have the problem, or when Croft decided against it. "Planned" means that the owner already had it on the list. The last column counts systems with a page or a component on the topic. It says how common a topic is, not how good the page is.

Codes: CS Cloudscape, PF PatternFly, CA Carbon, AT Atlassian, PR Primer, GL Pajamas, EL EUI, AN Ant Design, SG Saga, HE Helios, SH Shopify, GO GOV.UK, FL Fluent 2.

| Topic | Status | In Croft, or what is missing | Who covers it |
|---|---|---|---|
| **Purpose and principles** | | **Complete. A reader finds what wins in a conflict, and the roadmap says what a panel is.** | |
| What wins when rules conflict | covered | HIG "What wins when rules conflict" | 6: CS GL AN HE SG FL |
| What the guidelines leave open | partial | roadmap non-goals. The HIG does not say what a project decides | 2: PR GL |
| **Foundations** | | **Nearly complete. The look is the best covered layer.** | |
| Color, type, spacing, icons | covered | HIG "Look", `src/tokens.css` | 12: CS PF CA AT PR GL EL AN HE SH GO FL |
| Boxes and page width | covered | HIG "Look", ADR 0002, `Page`, `Section` | 12: CS PF CA AT PR GL EL AN HE SH GO FL |
| Density | covered | one density, no switch | 3: CS SH EL |
| Motion | covered | HIG "Motion", `src/motion.ts` | 8: CS PF CA AT PR GL AN FL |
| Light and dark | partial | `CroftProvider theme` follows the system. No rule on a switch for the person. Too small for an issue | 6: CS CA PR EL AN HE |
| Right-to-left text | out of scope | the panels are in Polish and English | 2: CS PF |
| **Frame and screen types** | | **Strong. Seven types with a question each. Missing: long entries and creating in steps.** | |
| Menu and way back | covered | `Shell`, `Page back` (one level) | 13: all |
| Overview | covered | type Start, `Page state`, `Highlights` | 6: CS PF CA GL EL AN |
| List | covered | type List, `DataTable` | 12: CS PF CA AT PR GL EL AN SG HE SH GO |
| List with details beside it | covered | type Queue, `Workbench`, `Pane` | 3: CS PF PR |
| Map or canvas | covered | type Map, `MapScreen` | 3: PF CA GL |
| Form page | covered | type Form, `Form` | 10: CS CA AT PR GL EL AN SG HE GO |
| Settings page | covered | type Settings, `Rows`. Saving is a separate topic below | 3: PR GL SH |
| Entry with many sections | missing | planned. `More` hides one part, nothing divides a long entry | 12: CS PF CA AT PR GL EL AN HE SH GO FL |
| Creating in steps | missing | `Form` is one page | 10: CS PF CA AT GL EL AN SG HE GO |
| Sign-in | missing | planned, issue 15 | 3: PF CA GO |
| People and their roles | missing | no model screen. Wait for a second panel that needs it | 1: AN |
| Overview that a person rearranges | out of scope | every panel looks the same, and the app chooses the numbers | 2: CS PF |
| **Situations** | | **The weakest layer. Croft covers the good path well and says little about what goes wrong.** | |
| Loading | covered | `Loading`, `rows={undefined}` | 9: CS PF CA AT PR GL EL AN FL |
| Old data, lost connection | missing | planned. Principle 1 asks for it, no component shows the age | 3: CS CA EL |
| A page or a part that failed | missing | planned. `Message` exists, but tables know only loading, empty and full | 7: CS PF CA PR EL AN GO |
| Empty list | partial | `Empty` does not tell first use, no result and all done apart | 9: CS PF CA AT PR GL EL AN SG |
| When a change is saved | partial | planned. Only code comments on `Switch` and `Checkbox` say it | 5: CS PR GL EL SG |
| Leaving with unsaved changes | missing | `Form` has a cancel link and no warning | 5: CS PR GL SG SH |
| Where a thing is edited | partial | planned. Rows and forms exist, no rule chooses between them, no editing in place | 5: CS PF AT PR EL |
| Two people change one thing | missing | planned | 2: CA PR |
| Undo and confirmation | covered | `Toast`, `ConfirmButton`, `typeToConfirm` | 5: CS PF CA PR GL |
| Command to a device | covered | HIG "Behavior", `Action busy` | none found |
| Work that takes minutes | missing | planned. `busy` and `Meter` do not show steps, time left or a result later | 9: CS PF CA AT PR GL EL AN FL |
| Actions on many rows | partial | `Workbench selection`. Open: what "all" means, and what if some fail | 5: CS PF EL AN HE |
| Filtering | covered | `useFilter`, pills. Search in a long list of values: issue 13 | 7: CS PF CA PR GL EL HE |
| View kept in the address | partial | `useFilter initial` can read it. No rule on filters, sort and return | 1: CS |
| Search in the whole panel | missing | planned. `SearchField` is for one list | 5: CA PR GL EL AN |
| Long lists | missing | planned. No pages, no "load more" | 10: CS PF CA AT PR GL EL AN HE GO |
| Rows inside rows, groups | missing | all lists are flat | 10: CS PF CA AT PR GL EL AN HE FL |
| Which message goes where | covered | bell, `Message`, `Toast` | 7: CS PF CA AT PR GL AN |
| Not allowed, or not now | missing | planned. `disabled` takes no reason | 8: CS PF CA PR GL EL AN HE |
| End of session | missing | planned | 1: CA |
| First run | missing | planned. `Empty action` covers one list | 8: CS PF CA AT PR GL HE FL |
| Help | covered | `Shell help` | 5: CS PF CA GL EL |
| What happened, and who did it | partial | lists of facts exist, no history of one thing | 4: CS PR EL AN |
| Comments | partial | `Comments`: a list and an open field. No way to correct or remove one, issue 46 | 2: AT EL |
| Choosing and moving columns | out of scope | each column must help a decision, so the app chooses | 3: CS PF EL |
| Order by dragging | out of scope | no panel needs it yet. WCAG 2.5.7 asks for buttons as well | 5: CS PF PR GL EL |
| News about features, surveys | out of scope | they serve the maker, not the person at work | 6: CS PF AT PR GL HE |
| Chat and AI answers | out of scope | open it when two panels have it | 7: CS PF CA AT PR GL FL |
| **Components** | | **Enough for the demos. Forms are the thinnest part.** | |
| Fields of a form | partial | `TextField long` and `CheckboxField` exist. No radio group with notes, number with a unit, or mark for optional | 12: CS PF CA AT PR GL EL AN SG HE GO FL |
| Sorting | partial | `DataGrid sort`. `DataTable` has none: issue 12 | not counted |
| Dates and ranges | missing | planned, issue 15 | 8: CS PF CA AT GL EL AN GO |
| A time that repeats | missing | no field for "every Monday at 22:00" | none found |
| Charts with axes | partial | `Chart`, one series over time or in comparison, issue 16. No rule on when to use one, look not chosen yet | 8: CS PF CA PR GL EL AN HE |
| Files | missing | planned | 8: CS PF CA EL AN HE GO FL |
| Copying a value | missing | `Code` can be selected, not copied with a press | 6: CS PF CA PR EL HE |
| Secret values | missing | `TextField type="password"` only | 6: PF GL EL AN HE GO |
| Machine output | covered | `Raw`, `Code` | 6: CS PF CA AT EL HE |
| **Words and formats** | | **Good rules on the amount of text. No list of words and no formats.** | |
| How text sounds, how much of it | covered | HIG "Text", findings on interface text | 12: CS PF CA AT PR GL EL AN SG HE SH FL |
| Text of an error | covered | HIG "Text": what happened and what to do | 8: CS PF CA AT PR GL EL AN |
| One word for one action | missing | the glossary has parts of a panel, not add, create, remove, delete | 4: PF CA PR EL |
| Time | missing | planned | 8: CS PF AT PR GL AN HE FL |
| Numbers and units | missing | planned | 2: PF AN |
| Text that does not fit | partial | one table column cuts it. No rule on how to read the rest | 5: CS PF CA PR EL |
| **Accessibility and devices** | | **Good on paper. Nobody has yet checked by hand, and issues 3 and 7 say so.** | |
| WCAG and contrast | covered | HIG "WCAG 2.2 AA", ADR 0003 | 12: CS PF CA AT PR GL EL SG HE SH GO FL |
| Phone | partial | rules in "Behavior". The dense table scrolls sideways: issue 14 | 5: CS PR EL HE SH |
| Keyboard shortcuts | missing | planned | 2: PR GL |
| Supported browsers | missing | planned. Three research files list the defects | 1: AN |
| **Process and enforcement** | | **Ahead on holding rules, behind on changing them.** | |
| Who holds a rule | covered | types, test or person on most rules, `croft-check` | 3: AT PR EL |
| Help for coding agents | partial | AGENTS.md here. For other projects: issue 8 | 7: CS PF CA AT PR HE SH |
| How a rule gets in or changes | missing | one sentence in the roadmap, ADRs for decisions | 8: CA PR GL EL SG HE GO FL |
| State of a component, versions | missing | release: issue 9 | 4: PR GL SG GO |

## 5. The systems

State on 2026-12-22. The licence is that of the repository.

| System | Made for | Latest seen | Licence |
|---|---|---|---|
| [Cloudscape](https://cloudscape.design/) | AWS consoles | 3.0.1441, 2026-12-17 | Apache-2.0 |
| [PatternFly](https://www.patternfly.org/) | Red Hat products | 6.7.0, 2026-10-15 | MIT |
| [Carbon](https://www.carbondesignsystem.com/) | IBM products | 11.123.0, 2026-12-16 | Apache-2.0 |
| [Atlassian](https://atlassian.design/) | Jira and others | button package 25.8.6 | Apache-2.0 (packages) |
| [Primer](https://primer.style/) | GitHub | React 38.50.0, 2026-12-16 | MIT |
| [Pajamas](https://design.gitlab.com/) | GitLab | changed 2026-12-22 | MIT style |
| [EUI](https://eui.elastic.co/) | Kibana | 124.1.0 | Elastic 2.0 or SSPL |
| [Ant Design](https://ant.design/) | enterprise panels | 6.7.4, 2026-12-14 | MIT |
| [Saga](https://grafana.com/developers/saga/) | Grafana | site dated 2025 | AGPL-3.0 (Grafana) |
| [Helios](https://helios.hashicorp.design/) | HashiCorp, moving to Carbon's look | 7.0.0 | MPL-2.0 |
| [Shopify](https://shopify.dev/docs/apps/design) | apps in its admin | web components 2.0. The React library is archived | not checked |
| [GOV.UK](https://design-system.service.gov.uk/) | public services, mostly forms | Frontend 6.6.0, 2026-10-15 | text OGL 3.0, code MIT |
| [Fluent 2](https://fluent2.microsoft.design/) | Microsoft 365 | React 9.75.3 | MIT (code) |

Not counted: **SAP Fiori** (page types and drafts look relevant, but the site refused automated reading), **Material 3** (made for apps first, known from its index), **GNOME** (desktop). [ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) describes keyboard behavior, not design, under the W3C Software and Document License. Smaller guides for one admin panel: [Discourse](https://meta.discourse.org/t/creating-consistent-admin-interfaces/326780) (2024) and [Adobe Commerce](https://developer.adobe.com/commerce/admin-developer/pattern-library/).

## 6. Sources and limits

Read on 2026-12-22 as Markdown or page text, some only in part:

- Cloudscape: [index](https://cloudscape.design/llms.txt), [refreshing](https://cloudscape.design/patterns/general/loading-and-refreshing/), [unsaved changes](https://cloudscape.design/patterns/general/unsaved-changes/), [timestamps](https://cloudscape.design/patterns/general/timestamps/), [disabled and read-only](https://cloudscape.design/patterns/general/disabled-and-read-only-states/), [filters in the address](https://cloudscape.design/patterns/general/filter-patterns/filter-persistence-in-collection-views/), and the criteria of create, edit, delete, details, dashboards and feedback
- Primer: [saving](https://primer.style/product/ui-patterns/saving), [degraded experiences](https://primer.style/product/ui-patterns/degraded-experiences), [edit](https://primer.style/product/scenario-patterns/edit), [delete](https://primer.style/product/scenario-patterns/delete), [new patterns](https://primer.style/product/contribute/handling-new-patterns)
- Pajamas, from its [repository](https://gitlab.com/gitlab-org/gitlab-services/design.gitlab.com): settings, saving, destructive actions, choosing a message, filtering, dates, obfuscation, philosophy
- Carbon: [patterns](https://www.carbondesignsystem.com/building-blocks/core/patterns/overview.md), common actions, disabled, read-only, status, notifications, login
- PatternFly: [patterns](https://www.patternfly.org/patterns/overview), actions, component usage, bulk selection, [state components](https://github.com/patternfly/react-component-groups)
- EUI: [errors](https://eui.elastic.co/docs/patterns/error-messages/), severity, save buttons, page template. Saga: [save](https://grafana.com/developers/saga/patterns/save/), navigation. Helios: [show, hide, disable](https://helios.hashicorp.design/patterns/disabled-patterns), buttons, multi-select
- Ant Design: list, exception and [data format](https://ant.design/docs/spec/data-format). Shopify: structure, navigation, layout. Fluent 2: [waiting](https://fluent2.microsoft.design/wait-ux). Atlassian: messages, dates. GOV.UK: [admin interfaces](https://designnotes.blog.gov.uk/2015/09/25/design-principles-for-admin-interfaces/) (2015)

Limits:

- Most counts come from indexes and lists of components. I did not read every page behind them, so a count can be off by one or two.
- "None found" means not in the pages and indexes above. Internal guidelines, which Primer and EUI mention, are not public.
- PatternFly's stale data warning is about an object that will be removed, not about old data, so it does not count.
- Fiori's draft handling is known from a search summary only.
- No system was tested with people here, and the order of the gaps is my judgment.
