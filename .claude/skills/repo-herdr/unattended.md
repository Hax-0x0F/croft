# Unattended runs

When the user lets work go on without them (overnight), write the grant in
`handoff/agreements.md` before starting. Say what is allowed (merges, pushes, worktree removal), how many agents
run at once, the usage budget they named, and when it ends.

- Before each agent start, check the free disk space with `df -h .`. A full disk stops every agent.
- A Mac that sleeps cuts the agents off. Ask the user to run `caffeinate -is` in a terminal until the work ends.
- When a usage limit stops the agents, set a wake-up for its reset time. Then resume each stopped agent.
- Stay inside the grant. When a limit is near or cannot be measured, stop starting new work.
- Anything the grant does not name waits for the user, with the question in `HANDOFF.md`.
- End with a short report in `HANDOFF.md`: what merged, what is waiting, what failed.
