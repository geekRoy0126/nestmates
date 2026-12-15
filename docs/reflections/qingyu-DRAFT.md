# Individual reflection — Qingyu Cheng (DRAFT)

> Draft prepared by Claude from the repo history (my commits, PR #1, my HW4 write-up, my review on PR #15). Rewrite
> every paragraph in my own words and change anything that isn't how I remember it before submitting.

## What I built and owned

My main piece of Nestmates is US8, the monthly fairness report: for one calendar month, how many effort points each
roommate did and how much money they paid and owed. I built it on December 1 in a fork, because I joined late and
had no push access yet. That's 23 commits: a committed plan, then one red → green (→ refactor) cycle per
acceptance criterion, fast-check properties, and a `/report` page. On December 14 Ruoyu merged PR #1 with its full
history. My `monthlyReport` replaced the second implementation that had been written during sprint 2, and the admin
page now shows my chore and expense lines. In sprint 2 I acted as the partner reviewer on the security work (SEC2,
PR #15).

## What Claude Code changed about how I work

**Explore before planning changed the design.** When the agent read the domain code first, it found that expenses had
no dates and that nothing recorded a chore as done. The obvious fix would have been to add a `date` to `Expense`,
which meant editing Ruoyu's balances code and tests. Instead, the plan added two new types, `DatedExpense` and
`ChoreCompletion`, and none of his code had to change. On a two-person project, avoiding that kind of collision
matters more than saving a few lines.

**Plan mode turned one sentence into six tests.** US8 was one line in the PRD. The plan split it into six testable
acceptance criteria, and I approved them before any code was written. Reviewing six small cycles was far easier than
reviewing one big diff. The red step for validation also caught a real bug: a chore completed by someone outside the
household was silently ignored, so the report would have shown wrong totals with no error.

**CLAUDE.md as shared memory.** `@docs/PRD.md` meant I never pasted acceptance criteria into the chat. When a fresh
clone failed twice (a lockfile from another OS, missing Next.js generated types), I wrote both into CLAUDE.md so
the next session, mine or Ruoyu's, wouldn't hit them again. I also changed a rule that named me into "the person
running the session", because the file belongs to both of us.

**Reviewing with an agent, but deciding myself.** On PR #15 I used Claude to read the diff, try the merge locally and
check its claims against the code. It found that the PR now conflicted in three files after #13 merged, and that the
plan listed a test that didn't exist. I decided what went into my review: approve once the conflict was fixed,
accept the assumed AC for `'unsafe-eval'`, and a non-blocking suggestion for the E2E test. The agent did the
checking; the judgment was mine.

## What didn't work

I started late. Joining from a fork after the HW4 deadline meant US8 was implemented twice, because my PR was
invisible to Ruoyu's sprint-2 planning. That was an ownership problem, not a technical one. The fix was to merge my
version and delete the duplicate, but it cost time we didn't need to lose. Our contribution is also uneven: most
sprint-2 commits are Ruoyu's or Claude's, and I don't want to hide that.

## What I'd do differently

Claim a story at sprint planning, work on a branch in the shared repo from day one, and review every PR as it opens,
not near the deadline. AI makes it easy for one partner to produce a lot of code fast. In a pair, that makes
visible ownership (assigned issues, partner reviews, standups) more important, not less.
