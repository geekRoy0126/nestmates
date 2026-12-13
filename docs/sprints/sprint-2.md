# Sprint 2 — a real, deployed app (2026-12-06 → 2026-12-16)

## Planning

**Goal:** a roommate can sign up, create or join a household, and use chores and money against a real database on a
public URL, with every gate in the pipeline green.

| Item | PRD / rubric | Owner | Branch | Status (2026-12-13) |
| --- | --- | --- | --- | --- |
| Households, invites, roles, 2–8 members (TDD) | US1 | Ruoyu (+ Claude) | `claude/gallant-goodall-87se9o` | ✅ 20 red→green pairs this sprint |
| Fairness report wired to the DB + admin page | US8 | Qingyu's domain (PR #1) + service by Ruoyu | — | ⚠️ two implementations exist; see below |
| PostgreSQL + Prisma + Auth.js, all pages | — | Ruoyu (+ Claude) | `feature/persistence-auth` (worktree, merged `--no-ff`) | ✅ |
| CI/CD, security gates, hooks, sub-agents, `/ship-pr` | — | Ruoyu (+ Claude) | `feature/ci-cd` (worktree, merged `--no-ff`) | ✅ in repo; needs secrets to run deploys |
| Vercel + Neon production deploy | — | _owner?_ | — | ⏳ `docs/deploy.md` |
| ≥ 2 PRs with writer/reviewer + C.L.E.A.R. | — | both | — | ⏳ |
| Blog post, video, reflections | — | both | — | ⏳ draft in `docs/blog/` |

**US8 decision needed:** Qingyu's PR #1 (`monthlyReport`, strict TDD, Dec 1) and this sprint's `fairnessReport` both
live in `src/lib/domain/report.ts`. Proposal: merge PR #1, keep Qingyu's domain function and tests, point
`reportAs` at it, and keep the regression test that payments are not counted as expenses. _Decide together and record
the outcome here._

## Standups
See [standups/](standups/) — one file per partner, written on the day.

## Retrospective
_To fill in together at the end of the sprint. Prompts, from what this sprint's history shows:_

- Two worktrees in parallel worked because they touched different files; the only conflict was `package.json` scripts.
- The `tdd-commit-guard` hook blocked a wrong label correctly (staging + red commit chained in one command), and twice
  blocked a commit it should not have (it matched text inside the commit body). Fixed in v2 and v3, with tests
  (`.claude/hooks/test-hooks.mjs`). What should a hook do when its own heuristics are wrong?
- Browser smoke tests found a bug no unit test had (payments counted as expenses in the report) → its own red test.
- Two people implemented US8 because the fork PR was invisible to the other's work. How do we keep issues assigned?
- Contribution balance between partners — what does each of us own in sprint 3?

| Change for next sprint | Owner |
| --- | --- |
| _…_ | _…_ |
