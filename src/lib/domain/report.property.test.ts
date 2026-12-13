import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { fairnessReport, type Completion, type DatedExpense } from "./report";

const memberIds = ["a", "b", "c", "d"];
const id = fc.constantFrom(...memberIds);
const day = fc.constantFrom("2026-11-30", "2026-12-01", "2026-12-15", "2026-12-31", "2027-01-01");

const completion: fc.Arbitrary<Completion> = fc.record({
  memberId: id,
  weight: fc.integer({ min: 1, max: 5 }),
  doneOn: day,
});
const expense: fc.Arbitrary<DatedExpense> = fc.record({
  id: fc.uuid(),
  description: fc.constant("x"),
  paidBy: id,
  total: fc.integer({ min: 1, max: 1_000_000 }),
  split: fc.constant({ mode: "even" as const }),
  date: day,
});

describe("fairness report invariants (US8)", () => {
  it("Σ paid = Σ owed = month's expense total; Σ effort = month's weights; shares sum to 100 or 0", () => {
    fc.assert(
      fc.property(
        fc.array(completion, { maxLength: 20 }),
        fc.array(expense, { maxLength: 10 }),
        (completions, expenses) => {
          const rows = fairnessReport({ memberIds, month: "2026-12", completions, expenses });
          const monthExpenses = expenses.filter((e) => e.date.startsWith("2026-12-"));
          const monthDone = completions.filter((c) => c.doneOn.startsWith("2026-12-"));
          const total = monthExpenses.reduce((s, e) => s + e.total, 0);
          const sum = (f: (r: (typeof rows)[number]) => number) => rows.reduce((s, r) => s + f(r), 0);

          expect(sum((r) => r.paid)).toBe(total);
          expect(sum((r) => r.owed)).toBe(total);
          expect(sum((r) => r.effortPoints)).toBe(monthDone.reduce((s, c) => s + c.weight, 0));
          expect(sum((r) => r.effortShare)).toBe(monthDone.length > 0 ? 100 : 0);
        },
      ),
    );
  });
});
