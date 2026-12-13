# Mutation testing baseline (Stryker)

`npm run test:mutation` mutates `src/lib/domain/**` and runs the domain tests (`vitest.domain.config.mts`).
First run, 2026-12-13, 589 mutants:

| File | Score | Killed | Timeout | Survived |
| --- | --- | --- | --- | --- |
| **All** | **88.01 %** | 476 | 38 | 70 |
| balances.ts | 96.30 | 26 | 0 | 1 |
| report.ts | 92.00 | 46 | 0 | 4 |
| household.ts | 91.86 | 79 | 0 | 7 |
| chore-definition.ts | 91.43 | 32 | 0 | 3 |
| chores.ts | 90.67 | 68 | 0 | 7 |
| split.ts | 89.19 | 99 | 0 | 12 |
| chore-actions.ts | 87.65 | 71 | 0 | 10 |
| settle.ts | 78.63 | 54 | 38 | 25 |
| errors.ts | 50.00 | 1 | 0 | 1 |

Break threshold is 70 %. Most survivors are error-message string literals (tests assert the `code`, not the
wording, on purpose) and equivalent mutants in `settle.ts`'s subset search (e.g. loop bounds that only change how
many partitions are tried, not the result). `settle.ts` is the place to add targeted tests next sprint.
