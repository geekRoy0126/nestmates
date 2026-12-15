# Plan — BUG2 Impossible `?month=` crashes the admin page (issue #22)

## Context
`src/app/h/[householdId]/admin/page.tsx` accepts `?month=` when it matches `^\d{4}-\d{2}$`, so `2026-13` reaches
`monthlyReport`, which throws `INVALID_DATE` (US8.6) and the page fails. The domain is right to reject it; the page
should validate the parameter at the boundary (CLAUDE.md: Zod at every boundary) and fall back to the current month,
like it already does for a missing or malformed value. Same pattern as BUG1 (#19, `isoDateSchema`).

## ACs
| AC | Test name | File |
| --- | --- | --- |
| BUG2.1 | `AC BUG2.1: monthParam accepts a real YYYY-MM and falls back for anything else` | `src/lib/validation.test.ts` |
| BUG2.2 | E2E `AC BUG2.2: an impossible ?month= shows the current month instead of failing` | `e2e/household-journey.spec.ts` |

## Design
```ts
// src/lib/validation.ts
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use a month like 2026-12.");
export function monthParam(raw: unknown, fallback: string): string;
```
The page calls `monthParam(raw, new Date().toISOString().slice(0, 7))`, the same UTC fallback it used before; no
domain change.
