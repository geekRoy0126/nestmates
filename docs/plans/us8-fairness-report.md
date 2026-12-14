# Plan — US8 Monthly fairness report (Qingyu's HW4 feature, in fork Julian-cheng22/nestmates)

## Context
Qingyu has no commits in the P3 repo yet and no push access, so this is done in a fork and offered to
`geekRoy0126/nestmates` as a PR. It is Qingyu's own Explore → Plan → Implement → Commit + strict TDD run for HW4,
done after the Nov 25 deadline (the commit dates will show that; the reflection will say so).

US8 is the only unstarted story that is pure logic and needs no DB/auth: "Per member: effort points done, money paid,
money owed, for a calendar month" (docs/PRD.md). Its single AC line is refined below before any code.

## Explore findings (Read + shell, this session)
- `CLAUDE.md`: pure domain core in `src/lib/domain/`, integer cents, determinism, `DomainError` with codes,
  explainable results (line items), AC ids in test names, `test(red)` / `feat(green)` / `refactor:` commits, plan
  committed to `docs/plans/` first, **no `Co-Authored-By` trailers**, fast-check for invariants.
- Reusable code: `splitExpense()` (`src/lib/domain/split.ts`) gives each member's owed part; `computeBalances()`
  (`balances.ts`) gives paid − owed with lines; `Expense`, `Member`, `Chore`, `Cents` types; `DomainError` (`errors.ts`).
  UI pattern: `src/app/ledger/page.tsx` (static page) + `src/components/LedgerSummary.tsx` (+ `formatCents`) fed from
  `src/lib/demo/household.ts`.
- Gaps for US8: **no dates** on expenses and **no record of chores done** (US4 isn't built). The report needs both.

## Design
New, additive types (existing `Expense` and `computeBalances` are not changed, so Ruoyu's code and tests stay as is):
- `DatedExpense = Expense & { date: string }` — ISO `YYYY-MM-DD`.
- `ChoreCompletion = { choreId: string; memberId: string; weight: number; doneOn: string }` — weight copied at
  completion time, so changing a chore's weight later doesn't rewrite past months.

`src/lib/domain/report.ts`:
`monthlyReport({ members, month: "YYYY-MM", completions, expenses })` →
`{ month, rows: ReportRow[] }`, `ReportRow = { memberId, points, paid, owed, choreLines, expenseLines }`.
Only items whose date starts with `month-` count (string compare, no `Date.now()`); money via `splitExpense`.

Refined ACs (added to docs/PRD.md in the plan commit):
- US8.1 Every member gets exactly one row, in join order, even with nothing that month (all zeros).
- US8.2 `points` = sum of weights of that member's completions dated in the month (first and last day included).
- US8.3 `paid` = totals of expenses they paid in the month; `owed` = their split parts; `paid − owed` equals
  `computeBalances` over the same month's expenses.
- US8.4 Across the household, total paid = total owed (money invariant).
- US8.5 Explainable: `choreLines` sum to `points`, `expenseLines` (paid/owed per expense) sum to `paid` and `owed`.
- US8.6 Rejected with `DomainError`: month not `YYYY-MM`, a date that isn't a real `YYYY-MM-DD` (new code
  `INVALID_DATE`), a completion or payer that isn't a member (`UNKNOWN_MEMBER`).

UI: `src/components/FairnessReport.tsx` — table (member, points, paid, owed, net) with the lines behind each number;
`src/app/report/page.tsx` static page with demo completions + dated expenses; link from the home page.

## Commits (one cycle per AC)
1. `docs(plan): plan US8 monthly fairness report` — this plan → `docs/plans/us8-fairness-report.md`, ACs → PRD
2. `test(red)` US8.1+US8.2 → `feat(green)` points per member → `refactor` (if any)
3. `test(red)` US8.3 → `feat(green)` paid/owed via `splitExpense`
4. `test(red)` US8.5 → `feat(green)` line items
5. `test(red)` US8.6 → `feat(green)` validation + `INVALID_DATE` → `refactor`
6. `test:` fast-check properties for US8.3/US8.4/US8.5 (`report.property.test.ts`)
7. `test(red)` FairnessReport renders rows and lines → `feat(green)` component → `feat(ui)` `/report` page + link
8. `docs:` CLAUDE.md iteration from this feature; Qingyu's session log + reflection in `docs/hw4/qingyu/`

## Verification
- Each red commit: the new test fails for the right reason (output saved for the session log).
- Before every commit: `npx vitest run <file>`, then `npm test`, `npm run typecheck`, `npm run lint`.
- End: `npm run test:coverage` (domain thresholds), `npm run build` (`/report` stays `○ Static`), open `/report` in dev.
- Push to the fork, open a PR to `geekRoy0126/nestmates`, ask Ruoyu to review.
