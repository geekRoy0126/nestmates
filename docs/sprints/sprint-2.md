# Sprint 2 — a real, deployed app (2026-12-06 → 2026-12-15)

## Planning

**Goal:** a roommate can sign up, create or join a household, and use chores and money against a real database on a
public URL, with every gate in the pipeline green.

| Item | PRD / rubric | Owner | Branch | Status (2026-12-16) |
| --- | --- | --- | --- | --- |
| Households, invites, roles, 2–8 members (TDD) | US1 | Ruoyu (+ Claude) | `claude/gallant-goodall-87se9o` | ✅ 20 red→green pairs this sprint |
| Fairness report wired to the DB + admin page | US8 | Qingyu (domain, PR #1) + Ruoyu (service, page) | PR #1 | ✅ merged |
| PostgreSQL + Prisma + Auth.js, all pages | — | Ruoyu (+ Claude) | `feature/persistence-auth` (worktree, merged `--no-ff`) | ✅ |
| CI/CD, security gates, hooks, sub-agents, `/ship-pr` | — | Ruoyu (+ Claude) | `feature/ci-cd` (worktree, merged `--no-ff`) | ✅ all jobs green on `main` |
| Vercel + Neon production deploy | #12 | Ruoyu (+ Claude) | `chore/vercel-build` (#25) | ✅ https://nestmates.vercel.app |
| ≥ 2 PRs with writer/reviewer + C.L.E.A.R. | — | both | #13, #15 (Ruoyu → Qingyu); #17, #18, #20 (Qingyu → Ruoyu); #23 | ✅ |
| Blog post, video, reflections | — | both | — | ⏳ blog and Qingyu's reflection written; video footage recorded; narration + Ruoyu's reflection left |

**US8 decision (2026-12-14):** Qingyu's PR #1 was merged with its history (strict TDD, Dec 1). Qingyu's
`monthlyReport`, tests and plan replaced the second implementation (`fairnessReport`) from this sprint; `reportAs` and
the admin page now use `monthlyReport` and show its chore/expense lines, and the regression test that settle-up
payments are not spending was kept.

## Standups
See [standups/](standups/) — one file per partner, written on the day.

## Retrospective
_Drafted by Qingyu (with Claude, from the repo history) on 2026-12-14; confirmed by Ruoyu on 2026-12-15 in the review
of PR #17, owners included._

**What worked**
- Two worktrees in parallel (persistence/auth and CI/CD) touched different files; the only conflict was the
  `package.json` scripts.
- The `tdd-commit-guard` hook blocked a wrongly labelled red commit (staging + red commit chained in one command).
- Browser smoke tests found a bug no unit test had (settle-up payments counted as spending in the report), and it
  got its own red test.
- The `security-reviewer` sub-agent found real issues before the PRs were opened: the sign-in race in #13 (20
  parallel guesses all reached bcrypt; red `32691d0` → green `577c021`) and injected `onerror=` handlers in #15 (fixed
  with `script-src-attr 'none'`).

**What didn't**
- The commit guard twice blocked an honest commit because it matched text inside the commit body. It needed v2 and
  v3, plus tests for the hook itself (`.claude/hooks/test-hooks.mjs`).
- US8 was implemented twice, because Qingyu's fork PR #1 was invisible to sprint-2 planning. It was resolved on
  2026-12-14 by merging #1 and dropping the duplicate.
- Still not deployed at the end of the sprint. The repo has no `VERCEL_TOKEN` / `PRODUCTION_DATABASE_URL`, so the
  production deploy job is red on `main`, and the AI review job is red without `ANTHROPIC_API_KEY`.
- #13 and #15 edited the same "Known gaps" paragraph in `docs/security.md`. The conflict was predicted in the PR, but
  it still needed a manual merge.
- PR #14 stayed open after all of its commits had reached `main` another way, and was only closed on 2026-12-14.
- Standups were not written on the day, and the contribution between partners is uneven.

| Change for next sprint | Owner |
| --- | --- |
| Assign every issue at planning; work only on assigned issues | both |
| Set up deploy and review secrets on day one of the sprint | Ruoyu (Vercel/Neon accounts) |
| Merge PRs that touch the same file one after the other, or split the file | both |
| Standups written on the day, 3+ per partner per sprint | both |
| Every PR gets at least one human partner C.L.E.A.R. review | both |
| Close a PR and delete its branch as soon as its work is on `main` | PR author |
| Qingyu owns at least one full user story end to end | Qingyu |
