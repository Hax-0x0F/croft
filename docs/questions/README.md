# Picture questions

Fourteen rounds of questions about the look, asked from 2026-12-22 to 2026-12-27. Open a round's `index.html` from disk to see what
was asked. The answers to rounds 1 to 8 are in [ADR 0002](../adr/0002-the-look-is-chosen-with-pictures.md). Round 9
is in [ADR 0005](../adr/0005-twelve-situations.md), and round 10, about forms, in
[ADR 0006](../adr/0006-nine-answers-about-forms.md). Round 11, about lists, large things and signing
in, is in [ADR 0007](../adr/0007-nine-answers-about-lists-and-signing-in.md). Round 12, about columns, keys, comments
and words, is in [ADR 0008](../adr/0008-twelve-answers-about-columns-keys-and-words.md). Round 13, one question about the place of the search
and the filters of a table, is in [ADR 0009](../adr/0009-the-filters-of-a-plain-table.md). Round 14, about the end of a session, is in
[ADR 0010](../adr/0010-another-person-signs-in-on-the-sign-in-screen.md). Its question about two people who change the
same fields is still open. Rounds 6 to 14 show live samples and need `pnpm dev`. Their
samples draw with today's library, so they may no longer look as they were asked. The pages are in Polish because the owner answers them, and they show the names that the demos had at that
time. A `shots.html` works only with the library of its round.

## How to make a round

1. Choose 6 to 12 questions that words cannot settle. Each has 2 to 4 versions of the same area, one of them the
   current one.
2. Describe the versions in the list `SHOTS` of a copy of `shots.html`, and open it under `pnpm dev` in a window
   1590 px wide (1830 px for round 5). It loads real demo screens and changes them with CSS or the DOM. `round-4/shots.html` is a full
   example. There `?only=NAME,NAME` repeats only some of the versions.
3. When `window.shots` is set, take one full-page screenshot (the firefox-devtools tools can do both) and save
   `window.shots.list` to a file. Run `cut.sh` on them.
4. Look at the contact sheet. Repeat a picture that cuts something off, or its version gets a worse chance.
5. Copy the newest `round-N/index.html`, replace the list `Q` and the images, and give its `localStorage` key a new
   number. The owner opens it under `pnpm dev`: `/docs/questions/round-N/index.html`. Publish it only when the owner
   asks for that, as with `round-12`.
   The page must not look like the samples: `round-6` has a dark page of its own, one question at a time, and no box
   around a box. Its first version used the look of Croft for both, and the owner could not tell them apart.
   When a version has to be tried and not only seen, skip steps 2 to 4 and build it live, as `round-7` does: `sample.tsx`
   draws one version of one question from the real library, and the page shows the versions in frames. Every question
   has two ordinary panels to compare.
   A proposal that needs only a yes or a no goes on one last page of short decisions, each with a small live example,
   as `round-8` does. There a question about a phone shows a window and a phone side by side.
   In `round-9` a sample names its own small buttons for states that take time to reach, such as old data, and the
   page draws them under the frame. Each version there says whether it was built on the day of the question or only proposed.
   `round-10` draws the keyboard of a phone itself, because a frame on a desktop has none.
   In `round-11` every version has a window and a phone, and a sample opens in the state where the versions differ.
   `round-12` can also be published as a private Claude artifact.
   `pnpm exec vite build --config docs/questions/round-12/vite.config.ts` puts it into `work/round-12`, as static files
   with relative addresses. The artifact runs in a sandbox. So the page and its samples talk with `postMessage` and
   never reach into each other, "Od nowa" makes a new frame, and a large view opens on the page itself, not in a new
   window. Test the built folder under the policy of the artifact server, also in an `iframe` with `sandbox`.
   `round-13` is built the same way. It has one question, so its page has no steps. Copy it for a single question.
6. The browser keeps the answers. The owner presses "Kopiuj odpowiedzi" and pastes them into the chat. Rounds 1 to 5
   could also save to a Claude page, so opened locally they show a red message that saving does not work.
7. Build the answers, then look at the real screen together. A picture has misled us once.
