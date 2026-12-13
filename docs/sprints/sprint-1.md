# Sprint 1 — domain core, test-first (2026-11-16 → 2026-12-05)

> Reconstructed on 2026-12-13 from the git history, PR #1 and the HW4/HW5 write-ups, because we did not keep sprint
> notes in the repo during sprint 1. Everything below links to its evidence. Standups for sprint 1 were in our chat,
> not in the repo; we are not backfilling them here.

## Planning

**Goal:** the rules that make Nestmates worth using — rotation, splits, balances, settle-up, report — as pure, tested
functions, so that sprint 2 only has to wire storage and UI around them.

| Item | PRD | Owner | Outcome | Evidence |
| --- | --- | --- | --- | --- |
| Chore rotation by effort points | US3 | Ruoyu | ✅ | `src/lib/domain/chores.ts`, `docs/plans/us3-chore-rotation.md`, HW4 session log |
| Split an expense (even / shares / exact) | US5 | Ruoyu | ✅ | `split.ts`, red/green commits 2026-11-23 |
| Explained balances | US6 | Ruoyu | ✅ | `balances.ts` |
| Settle up in the fewest transfers (incl. US7.5 exact minimum) | US7 | Ruoyu | ✅ | `settle.ts` |
| Monthly fairness report | US8 | Qingyu | ✅ in PR #1 (from a fork; not merged yet) | PR #1, `docs/hw4/qingyu/` on that branch |
| Define weighted chores | US2 | Ruoyu (via `/tdd-story` v1) | ✅ | commits `6df1ad9…120ab57`, `docs/hw5/logs/run1-v1-US2.md` |
| Mark done / swap | US4 | Ruoyu (via `/tdd-story` v2) | ✅ | commits `8723d91…c4cbb39`, `docs/hw5/logs/run2-v2-US4.md` |
| `/tdd-story` skill v1 → v2 → v2.2 | — | Ruoyu | ✅ | `.claude/skills/tdd-story/CHANGELOG.md` |
| Playwright MCP server | — | Ruoyu | ✅ | `.mcp.json`, `docs/hw5/mcp-setup.md` |

## Retrospective

**What worked**
- Pure domain + strict TDD: by the end of the sprint the domain had 100 % line coverage and fast-check properties for
  every invariant (sums equal totals, balances sum to 0, settlement zeroes everything).
- A skill made the TDD order repeatable; reading the v1 log line by line found seven ways it followed the letter and
  missed the point (HW5 retro). v2 fixed all seven.
- The MCP browser check found UX problems unit tests could not express (the "effort points after 4 weeks" line looking
  broken after marking someone away).

**What didn't**
- Nothing was usable by a real roommate: no database, no login, demo data only.
- Qingyu could not push (no collaborator access), so US8 lives in a fork PR, and the lockfile broke `npm ci` on a fresh
  clone (Qingyu's PR notes it).
- No sprint notes or standups in the repo, so this file had to be reconstructed.

**What we change in sprint 2**
| Change | Owner |
| --- | --- |
| Add Qingyu as a collaborator; merge or rebase PR #1 first | Ruoyu |
| Fix the lockfile so `npm ci` works on Linux CI | Ruoyu (done: `chore: sync package-lock`) |
| Standups in `docs/sprints/standups/`, 3+ per partner, written on the day | both |
| Every PR through CI + Claude C.L.E.A.R. review + partner review | both |
