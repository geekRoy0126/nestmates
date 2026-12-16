# Individual reflection — Ruoyu Wang

CS6983 · Project 3 _Nestmates_ (with Qingyu Cheng)

## What I owned

In sprint 1 I built the domain core test-first: the chore rotation (US3), expense splits, explained balances and
settle-up (US5–US7), plus US2 and US4 through my `/tdd-story` skill. In sprint 2 I turned that core into a real app:
PostgreSQL with Prisma, Auth.js sign-in, the household pages, the CI/CD pipeline with its security gates, the Claude
Code hooks and sub-agents, two security features (a sign-in rate limit and a Content-Security-Policy), and the Vercel
deploy. I also reviewed and merged Qingyu's PRs, including US8.

## What worked

**A pure domain made everything downstream cheaper.** Because no rule touches the database, the framework or the
clock, each acceptance criterion became a small red → green cycle, fast-check could state the invariants directly
(splits add up, balances sum to zero), and Stryker scored 88 %. When I added the database, the services needed only
31 integration tests, because they store results; they don't decide them.

**Checks beat instructions.** Version 1 of `/tdd-story` asked for TDD and got the form without the substance: it
called a test "red" when it failed on a missing import. Rewriting the skill helped, but the `tdd-commit-guard` hook
helped more, because it re-runs the staged tests and refuses a label that isn't true. It also blocked two honest
commits by matching text inside a commit body. Fixing my own hook, with tests for it, taught me that guardrails need
the same testing as the code they guard.

**A reviewer without my context found what I missed.** Before opening the rate-limit PR, a `security-reviewer`
sub-agent read the diff in a fresh context and found a race: twenty parallel guesses all read "zero failures" before
any was recorded. I made it a failing test first (twenty of twenty reached bcrypt), then serialised attempts with a
Postgres advisory lock. Exactly five get through now. I would not have looked for that on my own.

## What didn't

**Invisible work gets done twice.** Qingyu's US8 sat in a fork PR that wasn't part of my sprint planning, so a second
US8 was written. Merging hers was the right call, and doing it surfaced a real bug (an impossible `?month=` crashed the
admin page), but the root cause was process: unassigned work and a partner without push access.

**The split was uneven.** Most sprint-2 code was written by Claude in sessions I ran, and the commits carry my name.
The PR template's AI disclosure is where that is stated honestly; the retrospective says Qingyu should own a full story
end to end next time.

**Deployment was left too late.** Secrets weren't set up until the last days, so the production job was red for most
of the sprint. Under pressure I also pasted a Vercel token into a chat, which then had to be revoked. Setting up deploy
and review secrets on day one, directly in the provider's settings, is the first thing I would change.

## How I used AI

Claude Code wrote most of the code and much of the documentation. My part was steering and deciding: what to build
next, when to merge, and which option to take when there was a real choice. I deployed to Vercel rather than my own
server because the assignment asks for a Vercel URL. I merged Qingyu's US8 and dropped our duplicate. I agreed to the
database provider's terms myself instead of letting the agent click through them. One decision I would make
differently: early on I pushed a large batch straight to `main`, which skipped the PR review the workflow is built
around; everything after that went through PRs with sub-agent and partner reviews. The most useful habit was asking
for evidence: a red test before every fix, a screenshot of the crash before the BUG2 fix, a build log showing the
migrations ran. "It should work" stopped being an answer.

## What I'd do next

A per-IP rate limit to complement the per-email one, a nonce or SRI-based CSP, email verification, and the
receipt-to-expense assistant on the Claude Agent SDK.

---
_AI use: drafted with Claude Code from the project history (commits, PRs, reviews) at my request._
