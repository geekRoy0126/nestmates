# Plan — BUG1 Impossible dates are accepted (issue #19)

## Context
`isoDateSchema` in `src/lib/validation.ts` is a regex (`^\d{4}-\d{2}-\d{2}$`), so `2026-02-30` passes. It guards
expenses and settle-up payments (via `expenseInputSchema` in `money.ts#addExpenseAs`) and week navigation
(`weekSchema` in `actions.ts`). A stored impossible date makes `monthlyReport` throw `INVALID_DATE` for its month, and
`weekStartOf` on an invalid date throws a `RangeError` from `toISOString()`.

`src/lib/dates.ts#isIsoDate` already checks for a real calendar day (shape + UTC round-trip) and is tested.

## ACs
| AC | Test name | File |
| --- | --- | --- |
| BUG1.1 | `AC BUG1.1: isoDateSchema rejects dates that don't exist and accepts real ones, including leap days` | `src/lib/validation.test.ts` |
| BUG1.2 | `AC BUG1.2: expenseInputSchema rejects an expense with an impossible date` | same |

## Design
`isoDateSchema = z.string().refine(isIsoDate, "Use a date like 2026-12-31.")`, the same message as today. No change to
the domain: `monthlyReport` keeps its own check, which is now a second line of defence.
