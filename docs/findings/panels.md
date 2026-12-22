# Panels

## A work queue needs a different screen from a settings list

Triage needs filters, many columns and a side panel that keeps the list in view. A limit of 5 columns and one value per row suits settings, not a queue. Whether 8 columns beat 5 has not been tested.

- Evidence: [research](../research/building-a-hig.md), the agent's own conclusion, supported by Microsoft Sentinel triage, https://learn.microsoft.com/en-us/azure/sentinel/incident-navigate-triage, and NN/g on data tables, https://www.nngroup.com/articles/data-tables/
- Confidence: unknown (2026-12-22)

## More than five places need a grouped side panel

Platform guidelines put 3 to 5 places in a bottom bar and move to a side panel beyond that. These are recommendations, not measurements.

- Evidence: [research](../research/building-a-hig.md), Android navigation bar, https://developer.android.com/develop/ui/compose/components/navigation-bar, and GNOME view switchers, https://developer.gnome.org/hig/patterns/nav/view-switchers.html
- Confidence: likely (2026-12-22)

## Offer undo where possible and confirm where not

GNOME prefers undo. GOV.UK recommends a confirmation step for serious consequences that are hard to undo. Both fit one rule.

- Evidence: [research](../research/building-a-hig.md), GNOME dialogs, https://developer.gnome.org/hig/patterns/feedback/dialogs.html, and GOV.UK button, https://design-system.service.gov.uk/components/button/
- Confidence: likely (2026-12-22)

## A context file alone does not make agents better

Context files generally did not improve agent success and raised cost by more than 20%, though they help with non-standard practices. The study covers programming tasks, not UI. Put the rules that have no exceptions into types and tests.

- Evidence: [research](../research/building-a-hig.md), preprint, abstract only, https://arxiv.org/abs/2602.11988
- Confidence: likely (2026-12-22)

## AI review of a UI is a filter, not a judge

One study found that AI detected more problems than five experts. Another rated AI critique well below critique by people. They measure different things, so a person keeps the last word.

- Evidence: [research](../research/building-a-hig.md), the agent's own judgment from https://arxiv.org/abs/2507.02306 (abstract only) and https://arxiv.org/html/2407.08850v3
- Confidence: unknown (2026-12-22)

## Style bans alone do not give a finished look

In the robot vacuum panel, bans such as no shadows gave a result judged crude, because every element had the same weight. A rule should say what to emphasize. This is one case from one project.

- Evidence: [research](../research/building-a-hig.md), project files of the robot vacuum panel. No outside study.
- Confidence: unknown (2026-12-22)
