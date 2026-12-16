# Fair chores, clear bills: building Nestmates with Claude Code

_Ruoyu Wang and Qingyu Cheng · CS6983 Project 3 · December 2026 · [code on GitHub](https://github.com/geekRoy0126/nestmates)_

> Published on Medium: https://medium.com/@cheng.qin/fair-chores-clear-bills-building-nestmates-with-claude-code-9ec6264b460a
> Drafted with Claude Code from our repo history; sections 1 and 6 written by Qingyu.

## 1. The problem
If you have shared an apartment, you know the two arguments that never quite go away. The first is chores: someone
draws a rotation on the fridge whiteboard, one person goes away for a week, and by the end of the month nobody
agrees on who has done more. The second is money: whoever had a card out pays for groceries, the receipts pile up in
a group chat, and when someone finally says "I think I owe you about forty dollars", nobody can explain where the
number came from.

Both arguments come from the same thing: the numbers have no reasons attached. Nestmates splits chores and bills for
a shared apartment, and it always shows *why*. Every balance comes with the expenses that produced it, and every
chore assignment comes with the reason it went to that person: fewest effort points so far, a deterministic
tie-break, or who is away this week.

## 2. The design choice that paid off: a pure domain core
Every rule — chore rotation, expense splits, balances, the settle-up plan, household roles, the monthly report, even
the sign-in rate limit — lives in `src/lib/domain/` as a pure function: no database, no framework, no clock. Money
is integer cents everywhere.

That one decision made everything else cheaper. Test-first development was fast because a test is just input and
output. fast-check property tests could state the invariants directly: *the parts of a split add up to the total*,
*balances sum to zero*, *the settle-up plan zeroes everyone*. Mutation testing (Stryker) scored 88 % on the domain.
And the database layer only needed integration tests for storage and authorization, not for the rules.

The settle-up plan is a nice example of TDD changing the spec. The PRD asked for "at most n − 1 transfers"; while
writing tests we noticed that's easy to satisfy badly. Because a household has at most 8 people, the minimum is
computable exactly — n minus the largest number of groups that settle among themselves — so that became AC US7.5.

## 3. Claude Code as a teammate, with guardrails
- **CLAUDE.md** grew from a stack table into a v3 that imports the PRD, architecture, OWASP controls and the
  Definition of Done, so every session starts with the same rules.
- **A skill that had to be fixed.** `/tdd-story` v1 followed the letter of TDD and missed the point in seven ways
  we found by reading the run log line by line — e.g. calling a test "red" when it failed on a missing import. v2
  requires a stub that throws `not implemented`, so red means an assertion failed.
- **Hooks turn advice into checks.** The `tdd-commit-guard` hook re-runs the staged tests on every `test(red)` /
  `feat(green)` commit and refuses a label that isn't true. It also refused two honest commits because it matched
  text inside the commit body — we fixed our own hook twice, with tests for it.
- **Parallel worktrees.** Persistence/auth and CI/CD were built side by side and merged with `--no-ff`; later the
  sign-in rate limit and the Content-Security-Policy were developed in parallel too.

## 4. The reviewer that found a real bug
Before opening the sign-in rate-limit PR we ran two read-only sub-agents in fresh context: a `security-reviewer`
(OWASP checklist) and a `clear-reviewer` (C.L.E.A.R. framework). The C.L.E.A.R. reviewer approved. The security
reviewer found a race: the code read the failure count, ran bcrypt, then recorded the failure — so 20 parallel
guesses all read "0 failures" and all got a password check.

We didn't just patch it. We wrote the failing test first (`Promise.all` of 20 guesses → 20 password checks), saw it
red, then serialised attempts per email with a Postgres advisory lock — exactly 5 checks. The same review led to
pruning old rows and documenting the trade-off we *didn't* fix: per-email limits let anyone lock out an account they
know the email of. The CSP review similarly pushed us from "self-only" marketing to an honest description of what a
no-nonce CSP blocks.

## 5. What tests didn't catch until a browser did
- A browser smoke test showed settle-up payments counted as "money paid" in the fairness report → red test, fix.
- The expense form reused the "shares" value as an "exact" amount when switching modes → red test, `key={mode}`.
- The rate-limit E2E first "passed" five attempts that never reached the server: identical error messages can't tell
  attempts apart, so the test had to wait for each response.

## 6. Working as a pair
**Invisible work gets done twice.** Qingyu joined the shared repo late and, without push access yet, built US8, the monthly fairness report, in a fork and opened PR #1: 23 strict-TDD commits, one red → green cycle per acceptance
criterion. That PR wasn't part of Ruoyu's sprint-2 planning, so a second US8 implementation appeared on the main
line. When we noticed, we merged PR #1 with its history and kept only one implementation, plus Ruoyu's regression
test for a bug a browser had found (settle-up payments counted as spending). Nothing about the code was wrong. The
lesson was about ownership: with an AI assistant, either of us could produce a whole feature in an afternoon, so an
unassigned story is very easy to build twice. Assigning issues at planning and working on branches in the shared repo
from day one matter more with AI, not less.

**The AI reviewer and the human reviewer caught different things.** The `security-reviewer` sub-agent is excellent at
reading one diff line by line. It found the sign-in race in PR #13 and the injected `onerror=` handlers that
`'unsafe-inline'` would have allowed in PR #15. The partner review of #15 caught what a single diff doesn't show. #13
had just been merged, so #15 now conflicted in three files, and the review spelled out how to resolve the shared
"Known gaps" paragraph. It also noticed that the plan named a test that didn't exist, and it was where someone
actually decided to accept the assumed AC for `'unsafe-eval'`. The agent checks; a person makes the call.

**How we split the work.** In sprint 1, Ruoyu built the domain core (US2–US7) and the `/tdd-story` skill, and Qingyu
built US8. In sprint 2, Ruoyu built persistence, auth, CI/CD and the security features, and Qingyu reviewed PRs, merged
US8 into the database-backed app and wrote the sprint documentation. That split is uneven, and our retrospective says
so: next time each of us owns at least one full user story end to end.

## 7. What we'd do next
A per-IP rate limit, a nonce or SRI-based CSP, email verification, and the receipt → draft-expense assistant built
on the Claude Agent SDK.
