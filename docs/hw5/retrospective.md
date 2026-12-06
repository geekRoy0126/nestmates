# HW5 Retrospective — a `/tdd-story` skill and a Playwright MCP server for Nestmates

Ruoyu Wang · CS6983 · P3 Nestmates (with Qingyu Cheng)

## 1. How did the custom skill change my workflow? What became easier?

Before HW5, building a Nestmates user story meant re-explaining the same process every time. In HW4 I wrote a long
prompt for US5, then corrected Claude mid-way ("that red is just a missing import", "stage only the test file",
"quote the AC id"), then did it all again for US6 and US7. The rules were in CLAUDE.md, but CLAUDE.md says *what*
good code looks like, not *in what order* to work, and order is exactly what TDD depends on. `/tdd-story` packages
that order: pre-flight, ACs, plan commit, one red-green-refactor cycle per AC, gate, UI slice, browser check, report.

What became easier:

- **Starting a story is one line.** `/tdd-story US4` produced a committed plan, 9 ACs and 23 commits without a
  second prompt from me. I review a plan and a report instead of steering every cycle.
- **The commit history is gradeable on its own.** Each AC shows up as a `test(red)` / `feat(green)` pair whose red
  run, in the log, fails on an assertion. With v1 that wasn't true. Its first red on US2 was `Tests  no tests`, and
  two red commits were chained after the test run in the same command, so the "red" label was never actually
  checked.
- **Reviewing with my partner is easier.** v2 splits ACs into *From PRD* and *Assumed*. On US4 that put four
  invented rules (a done chore can't be swapped, a swap is accepted only once, …) in front of us as decisions,
  instead of hiding them as if the PRD said so. v1 had done exactly that on US2 (blank-name and frequency errors
  presented as PRD ACs).
- **Fewer wasted turns.** v1 lost turns to `cat > file <<EOF` and `python -` edits that our permission rules block.
  v2's hard rules and the `allowed-tools` front matter removed that whole class of failure.

What I learned about writing skills: **the first version fails on the letter, not the spirit.** v1 said "confirm it
fails", and the model did, on an import error. v1 said "commit", and it did, in the same command as the test run.
Every v2 change turns an intention into something checkable ("a failure on an assertion, not a missing import";
"read the result, then decide; never chain a run and a commit"). Running the skill on a real story and reading the
log line by line was the only way to find these. My own review of the commits had passed run 1 as fine. Iteration
also didn't stop at v2: v2's own run surfaced two more bugs (it probed the server with `curl`, which we deny, and the
skill named the wrong screenshot folder), fixed as v2.1 and v2.2. Each was found because the model reported a
skipped step honestly instead of faking it, which the skill explicitly asks for.

The cost is real: v2 spends about twice v1's tokens per story ($0.64 vs $0.30 on Sonnet), because it also builds UI,
runs coverage and the production build. Per acceptance criterion it is about the same, and it saves me the
correction round-trips, which cost far more of my time.

## 2. What did MCP integration enable that wasn't possible before?

Before, Claude Code could prove the *domain* correct (jsdom component tests, fast-check properties), but it could not
see the app. "Does ticking *Alex away* move Alex's chores?" was answered by a component test in jsdom, never by a
real browser running the hydrated Next.js page. With the Playwright MCP server, Claude drives a headless, isolated
Chrome through the **accessibility tree**: it clicked "Alex away" and "Mark Clean bathroom done" by their accessible
names, the same names our Testing Library tests query. That turned three things from impossible to routine:

1. **Acceptance checks of finished stories in the real app.** A 44-second run checked US3, US6 and US7 end to end:
   chores reassigned, all-away flagged *Unassigned*, ledger balances summing to $0.00, and the settle-up plan
   zeroing them. It also checked no horizontal scroll at 390 px, 0 console errors, and saved six screenshots as
   evidence.
2. **Finding problems unit tests can't express.** It noticed that after marking Alex away the "Effort points after
   4 weeks" line still reads 11 / 11 / 10. That is mathematically right, because the rotation rebalances later
   weeks. But to a roommate the toggle looks broken. It also noticed that ticking Week 1 silently reshuffles Weeks
   2–4. Both are UX bugs in *what a person sees*, and both are now in our backlog.
3. **Closing the loop inside the skill.** Step 5 of `/tdd-story` ends a story with a real browser check, so "done"
   means a roommate can do it on the page, not only that the tests pass.

Setup choices mattered as much as the server: project scope (`.mcp.json` in git, so my partner gets it on pull),
a pinned version, `--headless --isolated` so the agent never sees my real browser profile, and Claude Code's
approval prompt for repo-defined servers, which I think is the right default.

## 3. What would I build next?

- **A `PostToolUse` hook on `git commit`** that rejects a `test(red)` commit unless the staged test file fails when
  run, and a `feat(green)` commit unless it passes. Today the skill *asks* for real red. A hook would *enforce* it,
  including the one slip v2 still made (a cleanup commit chained after a test run).
- **A reviewer sub-agent** with read-only tools that the skill calls before the report. It would check the plan's
  AC table against the commits and test names and flag assumed ACs, in fresh context so it isn't biased by having
  written the code.
- **A Postgres MCP server** (read-only role on a Neon dev branch) once Prisma is wired. It would let the skill verify
  that a story's server action actually persisted rows. Playwright can only see the page.
- **A second skill, `/ux-check <route>`**, built from the MCP demo prompt: phone width, keyboard-only pass, console,
  screenshot, findings filed as GitHub issues. The demo found real UX problems in under a minute, which is worth
  making repeatable.
