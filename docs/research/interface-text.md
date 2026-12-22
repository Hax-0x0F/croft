# Is the amount of text the problem with interfaces made by AI?

This is the translated report of a research agent, dated 2026-12-22. Most pages were read through a summarizing tool or as abstracts where the report says so.

> Subagent report, verbatim. What follows from it for us: [the Text section of the HIG](../../HIG.md#text).

Marks:
- **[R]**: peer-reviewed study
- **[P]**: preprint, that is a paper before review
- **[C]**: consultancy or tool vendor
- **[O]**: opinion

The note "abstract" means that I did not read the whole paper.

## 1. Verdict

The impression is **partly right**. Unneeded text measurably harms people, and language models have a measurable tendency to be wordy. **However, I found no study that counted the text in AI-made interfaces** and linked it to how users fare.

The evidence does not show that the amount of text is the *main* problem. Putting content in order gives a similar gain to cutting it in half, and dense screens can be faster at work.

Confidence:
- high that unneeded text does harm.
- medium that AI adds it.
- low that it is the main cause.

## 2. People and text

| Study | Sample | Result |
|---|---|---|
| [Morkes and Nielsen 1997](https://www.nngroup.com/articles/concise-scannable-and-objective-how-to-write-for-the-web/) [C] | 51 people, 5 versions of a site | Task time: 359 s (original), 209 s (text half as long), 229 s (headings, lists, bold), 149 s (shorter, ordered and without advertising language) |
| [Weinreich et al. 2008](https://www.makinggood.ac.nz/media/1279/weinreich_2008_empirical_study_of_web_use.pdf) [R] | 25 people, ordinary web browsing | 52% of page visits lasted less than 10 s |
| [Summers 2005](https://eprints.rclis.org/7038/) (conference proceedings) | 50 people, a page about a medicine | Low-literacy readers: 46% → 82% successful tasks after a redesign. Language and layout were changed at once |
| [Leung et al. 2011](https://www.cs.ubc.ca/labs/edapt/papers/leung2011.pdf) [R] | 36 people | Icons read correctly. Younger: 52% without a label, 86% with a label. Older: 38% and 71% |
| [Wiedenbeck 1999](https://doi.org/10.1080/014492999119129) [R, abstract] | beginners | Icons alone clearly worst at the start. In the second session the difference almost vanished |
| [Lazonder and van der Meij 1993](https://doi.org/10.1006/imms.1993.1081) [R, abstract] | 64 students | A shortened manual: learning faster and better. This replicates a 1987 study |
| [Karreman et al. 2007](https://doi.org/10.1111/j.1468-3148.2006.00353.x) [R, abstract] | 2 × 20 people | Plain text helped people with intellectual disabilities and did not harm the others |

**Popular numbers that hold up poorly:**
- **"People read 20% of the text".** It is [Nielsen's estimate](https://www.nngroup.com/articles/how-little-do-users-read/), not a measurement. He calculated it from visit time and an assumed reading speed, and he says himself that he did not track eyes. From the formula he gives I get at most 36%, not his 28%. I cannot explain the difference.
- **["79% of people scan"](https://www.nngroup.com/articles/how-users-read-on-the-web/).** This agrees with 15 of 19 people in the 1997 study.
- **"124% better usability".** It is a mean of five measures, strongly inflated by the number of errors. The groups had about 10 people each.
- **["14 words per sentence = 90% comprehension"](https://insidegovuk.blog.gov.uk/2014/08/04/sentence-length-why-25-words-is-our-limit/).** GOV.UK cites a writing trainer. I did not find the source study.

## 3. Interfaces from AI

**What was measured:**
- **More elements on a page.** The home page of an app from Lovable has a median of 311 elements, a hand-made one 111 ([audit of 373 and 395 apps](https://www.researchsquare.com/article/rs-11284210/v1) [P]). These are code elements, not words. The comparison group is older hobby projects.
- **Icons without a name.** In the same audit, buttons without a name for a screen reader were present in 29.8% of apps from Lovable and 14.9% of hand-made ones. Most often these were icons alone.
- **Monotony.** A page from a model has on average 47 different repeating element layouts, and a page from the web 64 ([Oderinwale and Gelman 2026](https://arxiv.org/pdf/2612.04369) [P]).
- **Empty promises.** About 25% of the design decisions that the tools declare do not reach the interface. Different tools give a similar look and layout ([120 interfaces](https://arxiv.org/pdf/2607.22928) [P]).

**What practitioners say [O]:**
- A popular [list of "smells" of AI interfaces](https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb) names eyebrow titles above every heading, badges for the normal state and hints that repeat the content of a button. The author cautions that it is a text for agents, not an article.
- A [report filed against Codex](https://github.com/openai/codex/issues/17224) describes instructions for the model that land in headings and paragraphs.
- A [designer who works with agents](https://hackernoon.com/why-ai-agents-keep-designing-interfaces-for-themselves-instead-of-humans) describes the same: conversation context leaks onto the screen.

**A vendor confirms this indirectly [C].** OpenAI tells models [not to describe in the app its features or how to use it](https://developers.openai.com/api/docs/guides/frontend-prompt), [not to put the language of the prompt into the interface and to cut repetition](https://developers.openai.com/blog/designing-delightful-frontends-with-gpt-5-4).

**What I did not find:** the number of words per screen in AI-made and hand-made panels, the share of repeated text, or the effect of this text on users. I also did not come across a Polish study on the subject.

## 4. Causes, from the best proven

1. **Training rewards length.** In two of three studied datasets, 70 to 90% of the improvement in rating went together with mere lengthening of answers ([Singhal et al.](https://arxiv.org/pdf/2310.03716) [R]). In a test of 76 models, many added unneeded text where a short answer was enough ([YapBench 2026](https://arxiv.org/pdf/2601.00624) [P]). *Measured for chat. For interfaces it is an analogy.*
2. **Adding wins over removing.**
   - People: 41% found a solution by removing, and 61% after a reminder of this option ([Adams et al. 2021](https://gwern.net/doc/design/2021-adams.pdf) [R]). A [2024 replication](https://www.nature.com/articles/s41598-024-51549-y) [R] confirmed this in part.
   - GPT-4 had this tendency more strongly than people ([588 people, 680 trials](https://arxiv.org/pdf/2404.16692) [P]). *The tasks did not concern interfaces.*
3. **Prompt leaking onto the screen.** There are reports and a ban at a vendor, but nobody has given a frequency.
4. **Patterns from training data.** [OpenAI](https://developers.openai.com/blog/designing-delightful-frontends-with-gpt-5-4) and [Anthropic](https://claude.com/blog/improving-frontend-design-through-skills) write that a model without guidance falls back to the most common patterns [C]. That these are advertising pages and demos is likely, but not measured.
5. **No knowledge of the user's task.** Likely. OpenAI advises giving real content and the goal.
6. **No view of the screen, and the programmer does not delete.** Only likely.

## 5. Evidence against the hypothesis

- **Structure works almost like cutting.** In the 1997 study, ordering alone cut time by 36%, and shortening the text by 42%. The groups were too small to name a winner.
- **A dense screen can be better.** 110 nurses found test results faster on dense screens, with the same accuracy and satisfaction ([Staggers 1991](https://archive.hshsl.umaryland.edu/entities/publication/68e5f32d-b536-4e24-b6fc-d6772745fe88), doctoral thesis, abstract). This concerns data needed for the task, not explanations.
- **Good sites do not have fewer words.** Among long pages, high-rated and low-rated ones had a similar number of words (803 and 845, difference not significant). High-rated ones had a smaller share of body text, that is more headings and links ([Ivory et al. 2001](https://bebop.berkeley.edu/papers/chi2001.pdf) [R]).
- **The impression of complexity is not only text.** Non-text areas weighed somewhat more in the model than text ([Reinecke et al. 2013](https://kgajos.seas.harvard.edu/papers/reinecke13aesthetics.pdf) [R]).
- **Hiding has a cost.** A hidden menu lowered content discovery by more than 20% and lengthened tasks on a computer by at least 39% ([NN/g, 179 people](https://www.nngroup.com/articles/hamburger-menus/) [C]).
- **Explanations sometimes help.** In the hardest of three games, a tutorial lengthened play by 29%. In the two simpler ones it gave no clear gain ([more than 45 thousand players](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf) [R]).
- **"Too many options paralyze" is not a rule.** The mean effect of 50 experiments was close to zero ([Scheibehenne et al. 2010](https://edoc.unibas.ch/48789) [R, abstract]). A later analysis shows that it depends on conditions.

**Conclusion for the idea "icons instead of text":** an icon *beside* a short label yes, an icon *instead of* a label no. The exception is universally known signs.

## 6. Rules for the library and agents

**Principles that follow from the sources:**
1. Text does not describe the app, its features or technology (OpenAI [C]).
2. First remove repetition, then put in order, hide last.
3. An icon has a visible label (Leung, Wiedenbeck, [W3C](https://www.w3.org/TR/coga-usable/)).
4. Data needed for a decision stays visible. Cut explanations, not data.
5. The agent gets a separate "what to remove" step. This is my conclusion from the Adams study.

**Checks.** Count only the words written by the author, without user data.

| Check | Threshold | From |
|---|---|---|
| Main choices on a screen | up to 5 | W3C, recommendation |
| Sentence length | up to 25 words | GOV.UK, weak source |
| Helper text of a section | 1 sentence | OpenAI, practice |
| Icon-only buttons without a name for a screen reader | 0 | accessibility requirement (WCAG) |
| Overview screen | up to 80 words | my judgment |
| List or table | up to 40 words | my judgment |
| Form | up to 12 words per field | my judgment |
| Empty list | up to 25 words | my judgment |
| Error message | up to 30 words: what happened and what to do | my judgment |
| Subtitle that repeats the words of the heading | more than 50% shared words = remove | my judgment |
| Sentences without a decision, state or action | 0 | my judgment |
| Badge for the normal state | 0 | practitioners' opinion |

The thresholds from my judgment should give a **warning, not a block**. It is worth measuring your own panels first and setting the thresholds from their median.

## 7. Experiment for one person

**Question:** what helps more, less text or a better hierarchy?

**Four versions of each screen:**

| | Old layout | Better hierarchy |
|---|---|---|
| **Full text** | A | B |
| **Shorter text** | C | D |

- **C:** you only delete unneeded sentences. Sizes, order and colors stay.
- **B:** the words are identical to the letter. You change only size, grouping and order.
- **D:** both changes at once.

**Procedure:**
1. Take 4 screens and one task with an unambiguous answer for each, for example "which sensor needs attention?".
2. Invite 16 people who do not know the panel. Each sees each screen once and each version once, and you rotate the order.
3. Measure time to a correct answer, errors, first click and a 1 to 7 rating: "easy?" and "overwhelming?".
4. Compare A and B with C and D (effect of text), and A and C with B and D (effect of hierarchy).

**Rule written down before the start:** the hypothesis holds if cutting text gives a larger time gain than hierarchy and does not increase errors. If hierarchy wins, the hypothesis in this form falls.

**Limitation:** by my estimate, 16 people will detect only differences of around 30%. A smaller result means "we do not know", not "no effect".

**Cheap preliminary step:** count words and repetitions on your own panels and on a few good hand-made ones. I found no such comparison anywhere.

## 8. What could not be verified

- The full texts of the papers marked "abstract". I did not open Staggers's 1993 article, I rely on the description of her doctoral thesis.
- The exact effect in the meta-analysis of unneeded details in teaching (Sundararajan and Adesope 2020), so I do not give it.
- A study that separately tests the amount of text and the hierarchy in panels. I found none.
- A reliable source for a number of words per screen.
- Separate data on stress and on reading in a foreign language. I covered these groups hardly at all.
- I searched mainly in English, and the search engine favors sources from the USA. "I did not find" does not mean "does not exist".
