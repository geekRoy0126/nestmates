# HW4 session log (annotated) — Qingyu Cheng · US8 monthly fairness report

**When:** one Claude Code session on 2026-12-01, **after the Nov 25 HW4 deadline**. Ruoyu's HW4 run (US3, US5–US7)
is in `docs/hw4/`; this is my own run on a feature nobody had started.
**Where:** Claude Code in the Claude desktop app, working in my fork `Julian-cheng22/nestmates` (I don't have push
access to `geekRoy0126/nestmates` yet), branch `feature/us8-fairness-report`, offered back as a PR.
**Rules file:** the repo's `CLAUDE.md`, which imports `@docs/PRD.md` and `@AGENTS.md`.

> Notes in quote blocks like this one are my annotations. Everything else is what happened, with real output.

## 0. Setup

```
$ gh repo fork geekRoy0126/nestmates          → https://github.com/Julian-cheng22/nestmates
$ gh repo clone Julian-cheng22/nestmates      → origin = my fork, upstream = geekRoy0126/nestmates
$ git push --dry-run (to upstream, earlier)   → 403: Permission to geekRoy0126/nestmates.git denied to Julian-cheng22
```
> The 403 is why this is a fork + PR. The branch name was proposed by Claude and confirmed by me before the first edit.

## 1. Explore (read-only)

| Step | Tool | What it showed |
| --- | --- | --- |
| 1 | Read `CLAUDE.md` | Pure domain core in `src/lib/domain/`, integer cents, determinism, `DomainError` codes, explainable results, AC ids in test names, `test(red)`/`feat(green)`/`refactor:` commits, plan committed to `docs/plans/` first, no AI trailers |
| 2 | Read `docs/PRD.md` (pulled in by `@import`) | US8 is one line: "Per member: effort points done, money paid, money owed, for a calendar month." |
| 3 | `ls` + `grep "^export"` over `src/lib/domain` | Reusable: `splitExpense`, `computeBalances`, `Expense`, `Member`, `Chore`, `Cents`, `DomainError` |
| 4 | Read `types.ts`, `balances.ts`, `chores.ts`, `errors.ts` | **No dates on expenses and no record of chores done** (US4 isn't built) |
| 5 | Read `docs/plans/us3-chore-rotation.md`, `src/app/ledger/page.tsx`, `LedgerSummary.tsx` | Plan file format; UI pattern = static page + component fed by `src/lib/demo/household.ts` |

> This environment had no Glob/Grep tools, so file search used `ls` and `grep` through the shell; reading used Read.
> Finding 4 decided the design: add **new** types (`DatedExpense`, `ChoreCompletion`) rather than change `Expense`,
> so none of Ruoyu's code or tests had to move.

## 2. Plan (Plan mode)

Claude entered Plan mode (read-only), wrote the plan (context, explore findings, design, refined ACs US8.1–US8.6,
the commit sequence, verification) and asked for approval with ExitPlanMode. I approved it before any code existed.

```
4e27f76 docs(plan): plan US8 monthly fairness report     ← docs/plans/us8-fairness-report.md + ACs in docs/PRD.md
```
> Splitting one vague AC into six testable ones was the most useful part of planning: each became one red-green cycle.

## 3. Implement test-first (red → green → refactor), with the real failure output

**Before starting:** baseline `npm test` → 8 files, 78 tests passed.

> Two surprises on a fresh clone. `npm ci` refused: the lockfile (built on Windows) was missing optional packages
> (`@emnapi/runtime`, `@emnapi/core`); I used `npm install` and discarded the lockfile change. `npm run typecheck`
> failed on `main` too (`Cannot find name 'LayoutProps'`) until `npx next typegen` generated Next's types. Both
> became CLAUDE.md lessons (section 5).

### Cycle 1 — US8.1, US8.2 effort points
```
323302e test(red): monthly report has one row per member with effort points (US8.1, US8.2)
  FAIL  src/lib/domain/report.test.ts
  Error: Failed to resolve import "./report" from "src/lib/domain/report.test.ts". Does the file exist?
adb7104 feat(green): monthlyReport sums each member's effort points for the month      → 4/4 passed, 82 total
```

### Cycle 2 — US8.3, US8.4 money
```
4f20347 test(red): monthly report shows money paid and owed per member (US8.3, US8.4)
  × AC US8.3: paid is the total of the expenses the member paid that month
  × AC US8.3: owed is the member's part of each split that month
  × AC US8.3: paid − owed equals the member's balance over the same month's expenses
  AssertionError: expected +0 to be 270000
  Tests  3 failed | 5 passed (8)
1503b03 feat(green): monthlyReport adds money paid and owed using splitExpense        → 86 total
6ea7cd4 refactor: build the report rows in one pass over completions and expenses     → still 86, no behaviour change
```
> US8.4 (total paid = total owed) passed at the red step because both totals were still 0. The fast-check property in
> cycle 5 checks it for real.

### Cycle 3 — US8.5 explanations
```
5ab3a1b test(red): every report number comes with the lines behind it (US8.5)
  AssertionError: expected undefined to deeply equal [ …(2) ]
  Tests  3 failed | 8 passed (11)
c06fa0e feat(green): report rows carry chore and expense lines                        → 89 total
```
> `tsc` also failed at this red step (the fields didn't exist yet). CLAUDE.md said typecheck must pass before *every*
> commit, which can't be true for a red step on a typed API, so the rule was clarified.

### Cycle 4 — US8.6 invalid input
```
0449735 test(red): reject bad months, impossible dates and non-members (US8.6)
  × AC US8.6: rejects the month "2026-13"            × AC US8.6: rejects the completion date "2026-11-31"
  × AC US8.6: rejects the completion date "2026-02-29"   × AC US8.6: rejects a completion by someone who isn't a member
  …  Tests  14 failed | 12 passed (26)
b49b17f feat(green): monthlyReport rejects bad months, impossible dates and non-members  → 104 total
7ac4468 refactor: validate report input up front, then only add things up                → still 104
```
> The red step showed a real gap: a completion by a non-member was silently ignored. Days are validated by
> round-tripping through `Date.UTC`, which is pure, so 2028-02-29 passes and 2026-02-29 doesn't.

### Cycle 5 — invariants (fast-check)
```
5771511 test: fast-check properties for the monthly report (US8.1–US8.5)   → 6/6 passed on the first run, 110 total
```
> Not labelled `test(red)`: properties written after the examples drove the code were green immediately, and the
> history shouldn't claim a red step that never happened. Coverage after this: 100 % statements/lines on `report.ts`.

### Cycle 6 — UI
```
f661eba test(red): fairness report table and the lines behind it (US8.1–US8.3, US8.5)
  Error: Failed to resolve import "./FairnessReport" …
2e0d687 feat(green): FairnessReport shows the month's table and the lines behind it      → 114 total
30e0b52 test(red): a one-point chore reads "1 point", not "1 points"                     → 1 failed
7005773 fix(green): say "1 point" for a one-point chore                                  → 114 passed
53c85c7 feat(ui): /report page with a month of demo chores and dated expenses
```
> The "1 points" bug was spotted after the green commit. Following CLAUDE.md it went back to red with its own test
> instead of being slipped into the next commit.

## 4. Verify
```
npm test                → 10 files, 114 tests passed
npm run typecheck       → ok
npm run lint            → ok
npm run test:coverage   → domain 100 % statements/lines, 99.12 % branches (the one uncovered branch is in settle.ts)
npm run build           → ○ /  ○ /chores  ○ /ledger  ○ /report   (all static)
next start + GET /report → "November 2026 … Alex 11 $2,700.00 $1,421.23 $1,278.77 … Sam 10 … Kim 9 …"
```

## 5. Commit: CLAUDE.md iteration
```
6aa55c1 docs: CLAUDE.md lessons from the US8 fairness report
```
Added: the fresh-clone steps (`npm install` instead of `npm ci`, `npx next typegen` before `tsc`); typecheck applies
to green/refactor/docs commits, and a red step on a typed API may fail `tsc`; first-run-green property tests are
`test:`; ISO date strings validated via `Date.UTC`; the committer rule now says "the person running the session"
instead of naming me, because both of us now work with it; `docs/hw4/<partner>/` for each partner's own run.

## Context management in this session
> One long session, no `/clear` or `/compact`: the feature fit in context, and the plan file plus small commits meant
> nothing important lived only in the conversation. What carried context was the `@docs/PRD.md` import (the agent
> read the ACs without being pasted them), the committed plan, and saving each red output to a file as it happened
> so this log quotes real output instead of memory.
>
> Afterwards I ran a second, separate CLI session in a fresh clone to demonstrate the rest: the trust prompt showing
> the 19 pre-approved permissions, `/init` against the existing CLAUDE.md (it added two Layout lines and nothing
> else), `/context`, `/compact` (the session re-read the plan and PRD files, not the chat), `/clear` and
> `claude --continue`. Output and notes: `docs/hw4/qingyu/claude-md-init-and-context.md`.
