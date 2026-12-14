# HW4 Reflection — Claude Code Workflow & TDD

Qingyu Cheng · CS6983 · Project 3 *Nestmates* (with Ruoyu Wang)
Feature: US8 monthly fairness report · PR: https://github.com/geekRoy0126/nestmates/pull/1
Session log: `docs/hw4/qingyu/session-log-annotated.md`

**A note on timing.** I did this run on December 1, after the November 25 deadline. Ruoyu's HW4 run (US3 chore
rotation, US5–US7 money) was already in the repo; I had not contributed to P3 until then and had no push access, so
I worked from a fork and opened a pull request. Everything below is about my own run.

## 1. Explore → Plan → Implement → Commit vs. my previous approach

On P2 (HandUp) my role started as a reviewer. Ruoyu had built fourteen stacked PRs, and I read each diff after the
code existed, found bugs (an open redirect, races that returned 500), and fixed them test-first in my own PRs. That
worked, but I was always reacting to code someone else had already shaped.

This time the workflow made me shape the feature before any code existed.

**Explore changed the design.** Reading the domain code first showed two gaps: expenses have no dates, and there
is no record of chores being done (US4 isn't built). Without that, the obvious move would have been to add a `date`
field to `Expense`, which would have touched Ruoyu's balances code and tests. Instead the plan added two new types,
`DatedExpense` and `ChoreCompletion`, and nothing of Ruoyu's had to change.

**Plan turned one vague line into six testable ones.** US8 in the PRD was a single sentence. In Plan mode the
agent proposed six acceptance criteria (one row per member in join order, points within the month including its
first and last day, paid/owed consistent with the ledger, total paid = total owed, line items that add up, and
input validation). I approved the plan before any code, it was committed first, and the history follows it: one
red → green (→ refactor) cycle per AC. Reviewing a plan of six cycles was much easier than reviewing one large diff.

**Commit as a checkpoint.** Seventeen small commits for the feature itself meant every step could be checked on its own. When I noticed
that a one-point chore read "1 points" after the component was already green, the fix went back to red with its own
test instead of hiding in the next commit, which was exactly the problem we had in P2.

**TDD caught a real gap.** The red step for input validation showed that a chore completed by someone who isn't in
the household was silently ignored. Without writing that test first, the report would have quietly shown wrong
numbers.

## 2. Context management that worked

- **`@import` in CLAUDE.md.** `@docs/PRD.md` meant the agent read the acceptance criteria itself; I never pasted
  them into the chat, and test names quote the AC ids.
- **The plan file as shared memory.** Because the plan was committed, the conversation didn't have to remember the
  design; each step could be checked against the file.
- **Saving evidence as it happened.** Each red-step output was saved to a file immediately, so the session log
  quotes real failures instead of reconstructing them.
- **Updating CLAUDE.md with what went wrong.** A fresh clone failed twice (`npm ci` against a lockfile from another
  OS, and `tsc` missing Next's generated types). Both went into CLAUDE.md so the next session, mine or Ruoyu's,
  doesn't repeat them. I also changed a rule that named me ("never commit on behalf of Qingyu") to "the person
  running the session", since both of us now use the file.
- **The context commands, tried in a second session.** The feature itself fit in one session, so afterwards I ran a
  separate CLI session in a fresh clone (`docs/hw4/qingyu/claude-md-init-and-context.md`). `/init` on our already
  iterated CLAUDE.md didn't rewrite it: it checked the file against the code and added only two Layout lines for
  folders my feature had created. `/context` showed CLAUDE.md and its imports cost about 4.9k tokens in every
  session, which is why the file stays short and the detail lives in the PRD. After `/compact`, the session re-read
  the plan and PRD files rather than relying on the chat, which is the payoff of committing the plan. `/clear` and
  `claude --continue` worked as expected; in a longer feature I would `/clear` between the domain work and the UI.

## 3. What I'd do differently
Start on day one: claim a story at planning, work on a branch in the shared repo rather than a fork, and open
small PRs as I go instead of joining after the deadline.
