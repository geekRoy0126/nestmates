# Standups — sprint 2 — Ruoyu

<!-- Draft written by Claude from today's git/GitHub activity. Check every line, change it into your own words, then
delete this comment. Write the next entries yourself on the day. -->

### 2026-12-13 — Ruoyu
- **Done since last:** PostgreSQL + Auth.js + all household pages; CI/CD (lint, tests, E2E, audit, gitleaks, CodeQL,
  Claude review); hooks/sub-agents/`/ship-pr`; merged to `main` (`215baf5`). Created issues #2–#12. Opened PR #13
  (SEC1 sign-in rate limit) — the `security-reviewer` sub-agent found a race (parallel guesses bypassed the limit),
  fixed test-first before the PR. Opened PR #15 (SEC2 CSP), built in a parallel worktree.
- **Next:** Vercel + Neon production deploy (#12); review Qingyu's PR #1 and decide how US8 is merged (#9).
- **Blocked by:** repo secrets (`ANTHROPIC_API_KEY` for the Claude review job, `VERCEL_TOKEN`,
  `PRODUCTION_DATABASE_URL`); Qingyu needs collaborator access.
- **Claude Code note:** the `tdd-commit-guard` hook blocked a red commit because the hook process had no
  `DATABASE_URL_TEST` — correct behaviour, fixed by giving the session that variable, not by relabelling the commit.
