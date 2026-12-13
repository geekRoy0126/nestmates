# Claude Code hooks in Nestmates

Configured in `.claude/settings.json` (project scope, so both partners get them on pull). All hooks are Node scripts in
`.claude/hooks/`, so they run the same on our Windows laptops and in Linux/cloud sessions.

| Event | Matcher | Script | What it enforces | Blocks? |
| --- | --- | --- | --- | --- |
| PreToolUse | `Edit\|Write\|MultiEdit` | `protect-files.mjs` | No agent edits to `.env*` (except `.env.example`), applied `prisma/migrations/*/migration.sql`, `src/generated/**`, `AGENTS.md`, `package-lock.json` | yes (exit 2) |
| PreToolUse | `Bash` | `tdd-commit-guard.mjs` | A commit whose subject starts `test(red)` must have staged tests that **fail on an assertion**; `feat(green)` / `fix(green)` must have them **pass** | yes (exit 2) |
| PostToolUse | `Edit\|Write\|MultiEdit` | `format-on-edit.mjs` | Prettier on the edited file, so CI's format check never fails on agent edits | no |
| Stop | — | `quality-gate.mjs` | If `src/`, `e2e/` or `prisma/` changed, `typecheck`, `lint` and unit tests must pass before Claude ends its turn (skips when `stop_hook_active`, so it can't loop) | yes (exit 2 → Claude keeps working) |

Quality-enforcement hooks: `tdd-commit-guard` (PreToolUse) and `quality-gate` (Stop). The HW5 retrospective asked for
exactly the first one: "Today the skill *asks* for real red. A hook would *enforce* it."

## How they were tested before being enabled

Each script was run with hand-written hook input (the JSON Claude Code sends on stdin):

| Input | Expected | Result |
| --- | --- | --- |
| `protect-files` with `.env`, `.env.local`, an applied `migration.sql`, `src/generated/prisma/client.ts` | exit 2 | exit 2 ×4 |
| `protect-files` with `src/lib/money.ts`, `.env.example` | exit 0 | exit 0 ×2 (the `.env.example` case first returned 2 — a rule-order bug — fixed before the commit) |
| `tdd-commit-guard`, red label with a staged **passing** test | block | exit 2 "the staged tests PASS — this is not red" |
| `tdd-commit-guard`, red label with a staged test importing a missing module | block | exit 2 "fails for the wrong reason (missing import …)" |
| `tdd-commit-guard`, red label with a staged test failing on `expect(1).toBe(2)` | allow | exit 0 |
| `tdd-commit-guard`, green label with a failing staged test | block | exit 2 |
| `format-on-edit` on `export const   zz = {a:1}` | reformatted | `export const zz = { a: 1 };` |
| `quality-gate` with a type error in `src/` | block | exit 2 "Quality gate: typecheck failed" |
| `quality-gate` with `stop_hook_active: true` | allow | exit 0 |

## In real use (P3 build session, 2026-12-13)

Once `feature/ci-cd` was merged, the hooks were live in the same Claude Code session that was building the app.

1. **Blocked a chained red commit.** One command that staged `ExpenseForm.test.tsx` *and* made the red commit was
   refused ("red commit with no staged test file"): the hook runs before the command, when nothing was staged yet.
   Re-done as two commands; the guard ran the staged test, saw it fail on `expected "4.50", received "14.50"`, and
   allowed `902c96d`. The fix `b68565a` passed the green check.
2. **Found bugs in itself, twice.**
   - v1 searched the whole command for a label, so a docs commit whose heredoc *mentioned* the labels was blocked.
     Fix `f44efa4` (v2): only the `-m` subject is read.
   - v2 still read a `git commit -m "…"` that was only *quoted* inside a docs heredoc (this file's first draft).
     Fix `679eeea` (v3): heredoc bodies are stripped before parsing. Seven sample commands re-run: docs heredocs → 0,
     plain `feat:` → 0, non-commit → 0, red with nothing staged (plain, after a heredoc, single quotes) → 2.
   Lesson: a hook that parses shell text is a heuristic; keep its test cases next to it and re-run them on every change.
3. **Stop gate.** Every turn that ended with source changes ran typecheck + lint + unit tests before stopping.
