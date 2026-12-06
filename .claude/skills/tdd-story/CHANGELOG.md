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

## v2 test

v2 was run on a second real task, **US4 "Mark done / request swap"** — see
[docs/hw5/README.md](../../../docs/hw5/README.md) for the log and the comparison.
