# Draft — "Fair chores, clear bills: building Nestmates with Claude Code"

> Draft prepared from the repo history (2026-12-14). Sections 2–5 are factual and can be edited lightly; the ✍️
> parts are yours to write. Publish under both names only after both of you have rewritten it in your own voice.

## 1. The problem ✍️
_Your own apartment story: the whiteboard, the group chat, the "who paid for the toilet paper" argument._

Nestmates splits both chores and bills for a shared apartment, and it always shows *why*: every balance comes with
the expenses that produced it, and every chore assignment comes with the reason it went to that person.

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

## 6. Working as a pair ✍️
_Qingyu's US8 arrived as a fork PR while the other side also built US8 — what that taught you about visible
ownership. What the AI review caught vs. what the partner review caught. How you split work across sprints._

## 7. What we'd do next
A per-IP rate limit, a nonce or SRI-based CSP, email verification, and the receipt → draft-expense assistant built
on the Claude Agent SDK.
