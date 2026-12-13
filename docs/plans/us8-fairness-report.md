# Plan — US8 Monthly fairness report (admin)

PRD: "Per member: effort points done, money paid, money owed, for a calendar month."

## Context
- Money: `splitExpense` (`split.ts`) gives each member's owed part; reused so the report and the balances can never
  disagree.
- Effort: a completed chore is `{ memberId, weight, doneOn }`; weight comes from `ChoreDefinition` (US2).
- "Calendar month" is passed in as `"YYYY-MM"`; dates are ISO `"YYYY-MM-DD"` strings. No `Date.now()` in domain code
  (decision 3), so the caller picks the month.

## ACs
| AC | Source | Test name | File |
| --- | --- | --- | --- |
| US8.1 | PRD "effort points done" | `AC US8.1: effort points are the sum of weights of chores the member completed in the month` | `report.test.ts` |
| US8.2 | PRD "money paid, money owed" | `AC US8.2: paid and owed come from that month's expenses` | same |
| US8.3 | PRD "for a calendar month" | `AC US8.3: chores and expenses outside the month are ignored` | same |
| US8.4 | PRD "per member" | `AC US8.4: every member gets a row, in join order, even with nothing that month` | same |
| US8.5 (assumed) | not in PRD | `AC US8.5 (assumed): a malformed month is rejected (INVALID_MONTH)` | same |
| US8.6 (assumed) | decision 5 (explainable) | `AC US8.6 (assumed): each row says its share of the month's effort as a whole percent` | same |

Property: Σ paid = Σ owed = Σ totals of the month's expenses; Σ effort = Σ weights of the month's completions.

## Design — `src/lib/domain/report.ts`
```ts
type Completion = { memberId: string; weight: number; doneOn: string };
type DatedExpense = Expense & { date: string };
type ReportRow = { memberId; effortPoints; effortShare /* 0–100 */; paid: Cents; owed: Cents };
fairnessReport({ memberIds, month, completions, expenses }): ReportRow[]
```
New code: `INVALID_MONTH`.

## UI slice
`/h/[householdId]/report` (admin only, via `requireRole` from US1).
