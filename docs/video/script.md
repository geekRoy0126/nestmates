# Demo video — script (target 5–7 minutes)

Recorded by both partners. Times are targets. Use the production URL once #12 is deployed; until then `npm run build
&& npm start` locally.

| Time | Who | Screen | Say |
| --- | --- | --- | --- |
| 0:00–0:30 | Ruoyu | Landing page | The problem: chores on a whiteboard, bills by whoever had a card out, no one can explain a balance. |
| 0:30–1:30 | Qingyu | Sign up → create household → copy invite → second browser joins | US1: roles per household, invite link is a 192-bit secret; a roommate never sees it. |
| 1:30–2:30 | Ruoyu | Admin: add chores (weights) → Chores page: week schedule, "why" text, mark away | US2/US3: fewest cumulative points first, deterministic tie-break, the reason is shown. |
| 2:30–3:30 | Qingyu | Money: add an expense with shares 2:1:1 → balances with line items → settle-up plan → record payment | US5–US7: integer cents, leftover cents rule, minimum transfers. |
| 3:30–4:00 | Qingyu | Admin: monthly fairness report | US8 (Qingyu's TDD story). |
| 4:00–5:00 | Ruoyu | VS Code / terminal: `CLAUDE.md` @imports, `/tdd-story` run, a `test(red)` commit blocked by the hook | Claude Code workflow: skill v1→v2, hooks that check TDD is real. |
| 5:00–6:00 | Ruoyu | PR #13: sub-agent security review comment → red test `32691d0` → fix `577c021`; CI checks | Writer/reviewer: the security reviewer found a race; we proved it with a failing test first. |
| 6:00–6:30 | both | `git log --graph` (worktree merges), README Mermaid | Parallel worktrees; what we'd do next (per-IP limit, nonce CSP, Agent SDK receipt assistant). |

Checklist before recording: fresh DB, two browser profiles, font size up, notifications off, no `.env` on screen.
