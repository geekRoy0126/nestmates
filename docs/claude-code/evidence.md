# Rubric → evidence

Where each P3 requirement is shown in this repo, and what still needs a person. ✅ = in the repo and checked;
⏳ = needs a human action (secrets, a PR, a recording, a partner's input).

## Claude Code mastery

| Requirement | Evidence | Status |
| --- | --- | --- |
| CLAUDE.md with @imports, evolving | `CLAUDE.md` (v3 imports `docs/PRD.md`, `architecture.md`, `security.md`, `definition-of-done.md`, `AGENTS.md`); history: `git log --follow CLAUDE.md` | ✅ |
| Auto-memory for persistent project context | [docs/claude-code/auto-memory.md](auto-memory.md): one session saves four project facts, a new session recalls them without reading the repo (Qingyu, 2026-12-15, first run; memory files included) | ✅ |
| ≥ 2 skills, v1 → v2 iteration, usage | `/tdd-story` v1 → v2.3 (`.claude/skills/tdd-story/CHANGELOG.md`, `versions/`, runs in `docs/hw5/logs/`, used again for US1 this sprint); `/ship-pr` v1, first real run opened PR #23 (gates → two sub-agent reviews → PR with AI disclosure) | ✅ |
| ≥ 2 hooks incl. Pre/PostToolUse + quality gate | `.claude/settings.json`; PreToolUse `protect-files`, `tdd-commit-guard`; PostToolUse `format-on-edit`; Stop `quality-gate`; tests `node .claude/hooks/test-hooks.mjs` (13/13); real blocks and the v2/v3 fixes in `docs/claude-code/hooks.md` | ✅ |
| ≥ 1 MCP server in `.mcp.json` | Playwright MCP (`.mcp.json`, `docs/hw5/mcp-setup.md`, `docs/hw5/mcp-demo/`) | ✅ |
| ≥ 1 sub-agent | `.claude/agents/security-reviewer.md`, `clear-reviewer.md`, `test-writer.md`; run on PR #13 and PR #15 (reviews posted as PR comments; the security review of #13 found a race fixed test-first in `32691d0` → `577c021`) | ✅ |
| Worktrees, ≥ 2 parallel features | `feature/persistence-auth` and `feature/ci-cd` merged with `--no-ff` (`git log --graph --oneline`); SEC2 started in its own worktree while SEC1 was in review | ✅ |
| ≥ 2 PRs with writer/reviewer + C.L.E.A.R. | PR #13 (SEC1 rate limit), PR #15 (SEC2 CSP): template filled, AI disclosure, sub-agent C.L.E.A.R. + security reviews as comments; partner C.L.E.A.R. review of #15 by Qingyu ([review](https://github.com/geekRoy0126/nestmates/pull/15#pullrequestreview-6329926673)). Qingyu as writer, Ruoyu as reviewer: PR #17 (docs), #18 (CSP E2E follow-up), #20 (BUG1) ; Ruoyu's approving C.L.E.A.R. reviews of #17, #18, #20, #21 (2026-12-15, all merged); #23 (BUG2) awaiting Qingyu's review | ✅ |

## Engineering

| Requirement | Evidence | Status |
| --- | --- | --- |
| TDD for ≥ 3 features, red before green | US1, US2, US3, US4, US5–US7, SEC1 (PR #13), SEC2 (PR #15), US8 (Qingyu, PR #1, merged 2026-12-14), BUG1 impossible dates (Qingyu, PR #20: plan `dd98e71` → red `7cb30e5` → green `04021e8`) (`git log --oneline \| grep -E "test\(red\)\|feat\(green\)\|fix\(green\)"`) , BUG2 month parameter (PR #23: plan `dbb8a4c` → red `c180480` → green `4832d93`, E2E `3536c01` → `85dd589`) | ✅ |
| Unit + integration + E2E, ≥ 70 % coverage | 179 unit, 31 integration (Postgres), 9 Playwright on `main` (2026-12-16); 95.5 % lines / 87.5 % branches (`npm run test:coverage`) | ✅ |
| Property tests / mutation (bonus) | `*.property.test.ts` (fast-check); Stryker 88 % (`docs/testing/mutation-baseline.md`) | ✅ |
| CI: lint, format, tsc, tests, E2E, audit, AI review, preview + prod | `.github/workflows/ci.yml`, `codeql.yml`, `claude-review.yml` | ✅ all jobs green on `main` (`cd877db`, 2026-12-15), production deploy included; Claude review job green on PRs since `ANTHROPIC_API_KEY` was added |
| ≥ 4 security gates, OWASP, security DoD | `docs/security.md` (8 gates), `docs/definition-of-done.md`, `.githooks/pre-commit`, `.gitleaks.toml` | ✅ |
| Deployed on Vercel | https://nestmates.vercel.app (Neon via the Vercel marketplace; migrations in `vercel-build`); `docs/deploy.md` | ✅ |
| Agent SDK (bonus) | — | not started |

## Process and deliverables

| Requirement | Evidence | Status |
| --- | --- | --- |
| Sprints with planning + retro | `docs/sprints/`; sprint-2 retrospective drafted by Qingyu (PR #17), confirmed by Ruoyu | ✅ |
| Standups | `docs/sprints/standups/sprint-2-qingyu.md` (12-13 after the fact, 12-14, 12-15); `sprint-2-ruoyu.md` (12-13, 12-14 after the fact, 12-15) | ✅ 3 per partner |
| Issues with AC, branch per issue | Issues #2–#12 (US1–US8, SEC1, SEC2, deploy), #19 (BUG1, assigned to Qingyu); branches `feat/10-…`, `feat/11-…`, `fix/19-…` | ✅ |
| README with Mermaid | `README.md`, `docs/architecture.md` | ✅ |
| Blog, video, reflections | [Published on Medium](https://medium.com/@cheng.qin/fair-chores-clear-bills-building-nestmates-with-claude-code-9ec6264b460a), source `docs/blog/post.md` (sections 1 and 6 by Qingyu), `docs/video/script.md`, `docs/reflections/ruoyu.md`, `docs/reflections/qingyu.md`; silent demo footage via `scripts/record-demo.mjs`, narration in the video script | ✅ reflections (Ruoyu ~690 words, Qingyu ~500) / ✅ blog published, [video on YouTube](https://youtu.be/IaZNdv3MYGM) (form draft: `docs/submission/showcase-form.md`) |
