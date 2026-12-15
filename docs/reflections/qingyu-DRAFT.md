# Individual reflection — Qingyu Cheng

CS6983 · Project 3 _Nestmates_ (with Ruoyu Wang)

> Rewritten by Claude to follow the style of my HW4 reflection. I still need to read it line by line and change
> anything that isn't true to me before I submit it.

## What I owned

My part of Nestmates is US8, the monthly fairness report: for one month, the points each roommate earned and the
money they paid and owed. I built it on December 1, from a fork, because I joined late and couldn't push. It took 23
commits: the plan first, then one red → green cycle per acceptance criterion, then fast-check properties and a page.
On December 14 Ruoyu merged PR #1 with its history, and my `monthlyReport` replaced the second version that had been
written in sprint 2. In sprint 2 I was the partner reviewer on the security work.

## What Claude Code changed

**I shaped the feature before the code existed.** On P2 I mostly reviewed code after Ruoyu wrote it. This time,
Explore showed me that expenses had no dates and nothing recorded a chore as done. The easy fix was a `date` field on
`Expense`, but that meant changing Ruoyu's balances code and tests. The plan added two new types instead, and none of
his code had to change.

**The plan was easier to review than the code.** US8 was one sentence in the PRD. Plan mode turned it into six
acceptance criteria, and I approved them before anything was written. Then the red step for validation found a real
bug: a chore done by someone outside the household was silently ignored. Without that test, the report would have
shown wrong numbers and no error.

**CLAUDE.md is shared memory, so I treat it like code.** `@docs/PRD.md` meant I never pasted ACs into the chat. When
a fresh clone broke twice (a lockfile from another OS, missing Next.js types), I added both to CLAUDE.md so neither
of us would hit them again. I also changed a rule that named me to "the person running the session", because the
file is for both of us.

**Claude checks, I decide.** On PR #15 I had Claude try the merge locally. It showed the exact conflicts with #13 and
a test the plan mentioned that didn't exist. What went into my review was my call: approve after the conflict is
fixed, accept the assumed `'unsafe-eval'` rule, and leave the E2E idea as a suggestion only.

## What didn't work

I started late, and that cost us. My fork PR wasn't visible to Ruoyu's sprint-2 planning, so US8 was built twice.
That wasn't a code problem, it was an ownership problem. Our contribution is also uneven. Most sprint-2 commits are
Ruoyu's or Claude's, and I'd rather say that plainly than hide it.

## What I'd do differently

Claim a story at planning. Work on a branch in the shared repo from day one, not in a fork. Review each PR when it
opens, not the night before the deadline. With AI, one partner can produce a lot of code very fast. That's exactly
why a pair needs visible ownership: assigned issues, partner reviews, standups written on the day.
