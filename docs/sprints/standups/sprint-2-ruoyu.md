# Standups — sprint 2 — Ruoyu

<!-- Drafted by Claude from the git/GitHub activity of each day. Check every line, change it into your own words, then
delete this comment. The 12-14 entry was written on 12-15, after the fact, and is labelled so. -->

### 2026-12-15 — Ruoyu
- **Done since last:** reviewed and approved Qingyu's PRs #17 (reflection, standups, retro, blog sections), #18 (CSP
  violation recorder), #20 (BUG1 impossible dates) and #21 (evidence map) after running all of them together on `main`
  (209 tests, E2E 8/8), and merged them. Found BUG2 while merging US8 (`?month=2026-13` crashed the admin page):
  issue #22, red → green, and PR #23 opened with the `/ship-pr` skill (both sub-agent reviews pass). Recorded the
  silent side-by-side demo footage (`scripts/record-demo.mjs`).
- **Next:** production deploy (#12) once the secrets are in; record the narrated demo video with Qingyu; finish my
  reflection; publish the blog.
- **Blocked by:** `VERCEL_TOKEN`, `PRODUCTION_DATABASE_URL` and `ANTHROPIC_API_KEY` repo secrets (my accounts).
- **Claude Code note:** first real run of `/ship-pr`; the two sub-agents agreed on one nit (the plan named a `today()`
  helper that doesn't exist), which was fixed before the PR.

### 2026-12-14 — Ruoyu (written on 2026-12-15, after the fact)
- **Done since last:** merged PR #13 (SEC1) and PR #15 (SEC2, after resolving its conflicts with #13 in the PRD,
  `security.md` and the E2E file); merged the sprint-2 drafts (#16); merged Qingyu's PR #1 (US8) with its history and
  pointed the service and admin page at Qingyu's `monthlyReport`, keeping the payments regression test.
- **Next:** review Qingyu's new PRs; final deliverables.
- **Blocked by:** deploy secrets.
- **Claude Code note:** resolving two PRs that edit the same paragraph is still manual; the retro now says to merge
  such PRs one after the other.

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
