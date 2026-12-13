# Rubric → evidence

Where each P3 requirement is shown in this repo, and what still needs a person. ✅ = in the repo and checked;
⏳ = needs a human action (secrets, a PR, a recording, a partner's input).

## Claude Code mastery

| Requirement | Evidence | Status |
| --- | --- | --- |
| CLAUDE.md with @imports, evolving | `CLAUDE.md` (v3 imports `docs/PRD.md`, `architecture.md`, `security.md`, `definition-of-done.md`, `AGENTS.md`); history: `git log --follow CLAUDE.md` | ✅ |
| ≥ 2 skills, v1 → v2 iteration, usage | `/tdd-story` v1 → v2.3 (`.claude/skills/tdd-story/CHANGELOG.md`, `versions/`, runs in `docs/hw5/logs/`, used again for US1 this sprint); `/ship-pr` v1 | ✅ / ⏳ `/ship-pr` has not opened a PR yet |
| ≥ 2 hooks incl. Pre/PostToolUse + quality gate | `.claude/settings.json`; PreToolUse `protect-files`, `tdd-commit-guard`; PostToolUse `format-on-edit`; Stop `quality-gate`; tests `node .claude/hooks/test-hooks.mjs` (13/13); real blocks and the v2/v3 fixes in `docs/claude-code/hooks.md` | ✅ |
| ≥ 1 MCP server in `.mcp.json` | Playwright MCP (`.mcp.json`, `docs/hw5/mcp-setup.md`, `docs/hw5/mcp-demo/`) | ✅ |
| ≥ 1 sub-agent | `.claude/agents/security-reviewer.md`, `clear-reviewer.md`, `test-writer.md` | ✅ defined / ⏳ run them on a PR and keep the output |
| Worktrees, ≥ 2 parallel features | `feature/persistence-auth` and `feature/ci-cd` merged with `--no-ff` (`git log --graph --oneline`) | ✅ |
| ≥ 2 PRs with writer/reviewer + C.L.E.A.R. | PR template `.github/pull_request_template.md`; `claude-review.yml` | ⏳ open the PRs, partner reviews |

## Engineering

| Requirement | Evidence | Status |
| --- | --- | --- |
| TDD for ≥ 3 features, red before green | US1, US2, US3, US4, US5–US7 (`git log --oneline \| grep -E "test\(red\)\|feat\(green\)"`); US8 in Qingyu's PR #1 | ✅ |
| Unit + integration + E2E, ≥ 70 % coverage | 137 unit, 23 integration (Postgres), 5 Playwright; 94 % lines / 86 % branches (`npm run test:coverage`) | ✅ |
| Property tests / mutation (bonus) | `*.property.test.ts` (fast-check); Stryker 88 % (`docs/testing/mutation-baseline.md`) | ✅ |
| CI: lint, format, tsc, tests, E2E, audit, AI review, preview + prod | `.github/workflows/ci.yml`, `codeql.yml`, `claude-review.yml` | ✅ in repo / ⏳ secrets (`docs/deploy.md`) |
| ≥ 4 security gates, OWASP, security DoD | `docs/security.md` (8 gates), `docs/definition-of-done.md`, `.githooks/pre-commit`, `.gitleaks.toml` | ✅ |
| Deployed on Vercel | `docs/deploy.md` | ⏳ |
| Agent SDK (bonus) | — | not started |

## Process and deliverables

| Requirement | Evidence | Status |
| --- | --- | --- |
| Sprints with planning + retro | `docs/sprints/` | ✅ sprint 1 reconstructed / ⏳ sprint 2 retro together |
| Standups | `docs/sprints/standups/` | ⏳ both partners |
| Issues with AC, branch per issue | `.github/ISSUE_TEMPLATE/user-story.yml` | ⏳ create issues on GitHub |
| README with Mermaid | `README.md`, `docs/architecture.md` | ✅ |
| Blog, video, reflections | `docs/blog/` draft | ⏳ |
