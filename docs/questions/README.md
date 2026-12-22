# Picture questions

Five rounds of questions about the look, asked on 2026-12-22. Open a round's `index.html` from disk to see what
was asked. The answers to the first four are in [ADR 0002](../adr/0002-the-look-is-chosen-with-pictures.md). Round 5,
about a wide window and the right-hand column, waits for its answers. The pages are in Polish because the owner
answers them, and they show the names that the demos had at that time.

## How to make a round

1. Choose 6 to 12 questions that words cannot settle. Each has 2 to 4 versions of the same area, one of them the
   current one.
2. Describe the versions in the list `SHOTS` of a copy of `shots.html`, and open it under `pnpm dev` in a window
   1590 px wide (1830 px for round 5). It loads real demo screens and changes them with CSS or the DOM. `round-4/shots.html` is a full
   example. There `?only=NAME,NAME` repeats only some of the versions.
3. When `window.shots` is set, take one full-page screenshot (the firefox-devtools tools can do both) and save
   `window.shots.list` to a file. Run `cut.sh` on them.
4. Look at the contact sheet. Repeat a picture that cuts something off, or its version gets a worse chance.
5. Copy `round-3/index.html`, replace the list `Q` and the images, and publish the page as a private artifact.
   Question ids must be new, because old answers stay in its database.
6. The answers are in the collection `answers` of that database. The owner may also paste them into the chat.
7. Build the answers, then look at the real screen together. A picture has misled us once.
