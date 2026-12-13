# /tdd-story — version history

`SKILL.md` is the live version (v2). v1 is kept verbatim in [versions/SKILL.v1.md](versions/SKILL.v1.md); the git
history shows the same change (`feat(skill): /tdd-story v1` → `feat(skill): /tdd-story v2`).

## v1 → v2: what changed and why

v1 was tested on a real task, **US2 "Define weighted recurring chores"** (`claude -p "/tdd-story US2"`, log:
[docs/hw5/logs/run1-v1-US2.jsonl](../../../docs/hw5/logs/run1-v1-US2.jsonl), commits `947079c..120ab57`). It
finished: 10 commits, 91 tests green, typecheck and lint clean. But the log shows seven places where it followed the
letter of v1 and missed its point. Each v2 change is a fix for one of them.

| # | What v1 did on US2 (evidence) | Why it matters | v2 change |
| --- | --- | --- | --- |
| 1 | The first "red" run printed `Tests  no tests`: the test imported `./chore-definition`, which did not exist yet. That was committed as `test(red)` (`6df1ad9`). | A file that fails to load is not a failing test. It proves nothing about the behaviour; any typo looks the same. | Step 3.1: create a stub that throws `not implemented` on the first cycle; list what does **not** count as red (`no tests`, import/syntax/type error, an older test failing). |
| 2 | Cycles 3 and 4 ran `npx vitest run … ; git add -A src && git commit -m "test(red)…"` in **one** command. The commit happened before the model could see the result. | A red commit has to come *after* seeing red, or the `test(red)` label can be false. | "Run, read, then decide" rule; never chain a test run and a commit. Plus: a test that is already green is committed as `test:` with a reason, not as red. |
| 3 | Staged with `git add -A src` every time. The `feat(green)` commit for US2.1 (`1e33442`) also changed `chores.ts` (exported `MIN_WEIGHT`). | `-A` would have picked up any stray file; changes outside the AC hide in green commits (the P2 retro problem CLAUDE.md warns about). | Stage by path only; green touches only the files the plan names; untracked files you didn't create are never staged. |
| 4 | Invented requirements without flagging them: `US2.4` "a blank name is rejected" and an `INVALID_FREQUENCY` code are not in the PRD; the report presented them as PRD ACs. | The PRD is the contract with the partner. Invented rules should be visible so they can be accepted or rejected. | Step 1: two lists, **From PRD** (quoted) and **Assumed**; assumed ACs are tagged `(assumed)` in test names, plan and report. |
| 5 | Tried `cat > file <<'EOF'` and `python -` to write files; both were blocked (`Contains brace with quote character`, `requires approval`). Two turns lost. | Wasted turns, and on Windows these mangle UTF-8 (the plan file has `Plan �` in the log). | Hard rule: Write/Edit tools only. `allowed-tools` in the front matter pre-approves exactly the commands the workflow needs. |
| 6 | Stopped at the domain layer. No coverage run, no build, nothing a user could see. | CLAUDE.md enforces coverage thresholds on the domain; a story is "done" for a roommate only when it is on a page. | Step 4: coverage is part of the gate. Step 5: optional UI slice, test-first with Testing Library, `npm run build` must keep the route static, and a **browser check through the Playwright MCP server** (HW5 Part 2) with a screenshot. `domain-only` argument to skip it. |
| 7 | The plan had no table mapping AC → test name → file, and the report gave commit hashes in a vague list. | Graders and the partner need to trace every AC to a test and a commit. | Plan and report both carry the AC table (source, test name, file, green commit). Pre-flight step stops early on a dirty tree or a missing story id. |

What v1 already did well and v2 keeps: one AC per cycle, `AC USn.k` test names, plan committed before code, the
refactor that moved the weight rule into one place (reuse is now an explicit instruction in step 2).

## v2 result on US4 "Mark done / request swap"

Log: [docs/hw5/logs/run2-v2-US4.md](../../../docs/hw5/logs/run2-v2-US4.md), commits `8723d91..c4cbb39`.
Each v1 problem, checked again in the v2 log:

| # | v1 problem | v2 on US4 |
| --- | --- | --- |
| 1 | red = missing import | First red was `Error: not implemented` from the stub; later reds were `AssertionError: expected undefined to be 'NOT_ASSIGNEE'`. Model wrote "Red for the right reason" before committing. |
| 2 | test run chained with red commit | Every red commit came in the call *after* the failing run. One slip: the `chore:` lint-cleanup commit `5f33363` was chained after a property-test run with `;` (not a red commit, but the rule says never). |
| 3 | `git add -A src` | 0 uses; every `git add` names files. Untracked `docs/hw5/` and `scripts/…` were left alone and reported. |
| 4 | unflagged invented ACs | 5 PRD ACs + 4 tagged `(assumed)` (US4.6–4.9) in plan, test names, commit subjects and report. |
| 5 | blocked heredoc/python writes | 0; Write/Edit only. |
| 6 | domain only, no coverage/build | Coverage 100 % lines, build `○ (Static)` for all routes, UI slice "Mark done" built test-first (`471b589` red → `c4cbb39` green). Property tests that already held were committed as `test: … already holds` (`2372cfc`). |
| 7 | no AC→test→commit trace | Plan has the AC table; report gives the green commit per AC. |

New problem found by v2's own run: **the browser check was skipped**. v2 said "if localhost responds", so the model
probed with `curl`, which `.claude/settings.json` denies, and then (correctly) reported the check as not done
instead of faking it.

## v2.1 — probe with the browser, not curl (`b956d61`)

Step 5 now tells the model to probe with `mcp__playwright__browser_navigate` and lists the exact sequence (snapshot →
click by accessible name → console errors = 0 → screenshot). Re-run of step 5 on US4:
[run3-v2.1-US4-browser.md](../../../docs/hw5/logs/run3-v2.1-US4-browser.md) — pass in 8 tool calls / 15 s: "Mark
Clean bathroom done" → row shows **Done**, button disabled, 0 console errors.

## v2.2 — screenshot path (`3737205`)

The same run reported that the skill was wrong about where screenshots go: a relative `filename` is resolved from the
repo root, not `.playwright-mcp/`, so the PNG landed untracked in the root. Step 5 now saves it as
`docs/plans/<usn>-<slug>.png` and commits it.

## v2.3 — persistence slice, E2E scoping, commit-guard etiquette (P3)

Found while building US1 (household membership), US8 (fairness report) and the Prisma service layer in P3, following
this skill's order of work (plan commit → one red/green pair per AC → property test → gate). Evidence is in the git
history: `docs: plan US1 … US8` → `test(red)`/`feat(green)` pairs for US1.1–US1.8 and US8.1–US8.7, then
`test(red): households service …` → `feat(green): households service …` for the integration layer.

| What happened | Why it matters | v2.3 change |
| --- | --- | --- |
| v2 stopped at a client component over seed data. With Prisma wired, a story wasn't usable until a service stored it, and the service tests needed a real DB. | "Done" moved: a roommate can only use a story once it persists. | New step **4b Persistence slice**: service red-first against `DATABASE_URL_TEST`, one authorization test per function, migrate + `prisma generate`, server action with Zod. |
| v2 said "the page stays static". Authenticated pages read the session, which Cache Components only allows inside `<Suspense>`. | The rule had become wrong, not just incomplete. | Step 5: session reads inside `<Suspense>`; build must show ○ or ◐. |
| The first E2E failed with "strict mode violation: getByLabel('Email') resolved to 2 elements" after a client navigation. | Next.js 16 keeps the previous route mounted but hidden; label queries see both. | Step 5: scope Playwright queries to the visible form/region. |
| The new `tdd-commit-guard` hook blocked a one-line "stage the test and make the red commit" command, because the hook runs before the command, when nothing is staged yet. | That's the hook working as designed: stage, look, then commit. | Hard rule: stage in one command, commit in the next; read the hook's output when it blocks. |
| `prisma migrate dev` in Prisma 7 did not regenerate the client; the next test run failed with `PrismaClientValidationError` on the new column. | Looked like a code bug, was a stale client. | Step 4b: run `npx prisma generate` after a migration. |
