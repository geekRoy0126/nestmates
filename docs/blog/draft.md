# Draft — "Fair chores, clear bills: building Nestmates with Claude Code"

> Outline + facts from the repo. Rewrite in your own voices before publishing; add the parts only you can write
> (marked ✍️). Numbers are from 2026-12-13.

## 1. The problem (✍️ your own apartment story)
Chores on a whiteboard, bills paid by whoever had a card out, nobody can explain a balance. Nestmates splits both and
shows *why*: every balance has line items, every chore assignment has a reason.

## 2. The design choice that paid off: a pure domain core
- All rules in `src/lib/domain/` — no Next.js, no Prisma, no clock. Money in integer cents.
- Consequence: TDD was cheap, fast-check could state the invariants ("balances sum to 0", "settlement zeroes
  everything"), Stryker reached 88 %, and the database layer needed only 23 integration tests.
- Settle-up in the *minimum* number of transfers: with ≤ 8 members it's exact — n − (max number of groups that settle
  among themselves). (US7.5 came out of a TDD session, not the original PRD.)

## 3. Claude Code as a teammate, with guardrails
- `CLAUDE.md` grew from a stack table to a v3 with @imports for architecture, OWASP controls and the Definition of Done.
- `/tdd-story` v1 → v2: reading the v1 log found seven ways the agent followed the letter of TDD and missed the point
  (e.g. "red" from a missing import). v2 requires a real assertion failure.
- Hooks: the TDD commit guard re-runs staged tests and blocks a `test(red)` commit that doesn't fail. It also blocked
  two honest commits because it matched text in the commit body — we fixed our own hook twice, with tests.
- Parallel worktrees: persistence/auth and CI/CD built side by side, merged `--no-ff`.

## 4. What tests didn't catch
- A browser smoke test showed settle-up payments counted as "money paid" in the fairness report → red test, fix.
- The expense form reused the "shares" value as an "exact" amount when switching modes → red test, `key={mode}`.

## 5. Working as a pair (✍️)
- Qingyu's US8 arrived as a fork PR while the other side also built US8 — what we learned about visible ownership.
- Writer/reviewer PRs with C.L.E.A.R.; what the AI review caught vs. what the human review caught.

## 6. What we'd do next
Rate limiting on sign-in, a Content-Security-Policy with nonces, the receipt → draft-expense assistant (Agent SDK).
