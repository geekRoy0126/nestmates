import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { computeBalances } from "./balances";
import { monthlyReport, type ChoreCompletion, type DatedExpense } from "./report";
import type { Member } from "./types";

const ids = ["m0", "m1", "m2", "m3", "m4"];
const members: Member[] = ids.map((id) => ({ id, name: id.toUpperCase() }));
const MONTH = "2026-11";
// Days around November too, so filtering by month is exercised: Oct 30–31, all of November, Dec 1–2.
const days = [
  "2026-10-30",
  "2026-10-31",
  ...Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`),
  "2026-12-01",
  "2026-12-02",
];
const dayArb = fc.constantFrom(...days);
const memberArb = fc.integer({ min: 0, max: ids.length - 1 });

const completionsArb = fc.array(
  fc.record({ member: memberArb, weight: fc.integer({ min: 1, max: 5 }), doneOn: dayArb }),
  { maxLength: 30 },
);
const expensesArb = fc.array(
  fc.record({
    payer: memberArb,
    total: fc.integer({ min: 1, max: 500_000 }),
    among: fc.uniqueArray(memberArb, { minLength: 1, maxLength: ids.length }),
    date: dayArb,
  }),
  { maxLength: 20 },
);

const toCompletions = (rows: { member: number; weight: number; doneOn: string }[]): ChoreCompletion[] =>
  rows.map((r, i) => ({ choreId: `c${i}`, memberId: ids[r.member], weight: r.weight, doneOn: r.doneOn }));
const toExpenses = (rows: { payer: number; total: number; among: number[]; date: string }[]): DatedExpense[] =>
  rows.map((r, i) => ({
    id: `e${i}`,
    description: `E${i}`,
    paidBy: ids[r.payer],
    total: r.total,
    split: { mode: "even", among: r.among.map((n) => ids[n]) },
    date: r.date,
  }));

const inMonth = (date: string) => date.startsWith(`${MONTH}-`);

describe("monthlyReport invariants", () => {
  it("AC US8.1: one row per member, in join order", () => {
    fc.assert(
      fc.property(completionsArb, expensesArb, (c, e) => {
        const report = monthlyReport({ members, month: MONTH, completions: toCompletions(c), expenses: toExpenses(e) });
        expect(report.rows.map((r) => r.memberId)).toEqual(ids);
      }),
    );
  });

  it("AC US8.2: total points equal the weights of the month's completions", () => {
    fc.assert(
      fc.property(completionsArb, (c) => {
        const completions = toCompletions(c);
        const report = monthlyReport({ members, month: MONTH, completions, expenses: [] });
        const expected = completions.filter((x) => inMonth(x.doneOn)).reduce((s, x) => s + x.weight, 0);
        expect(report.rows.reduce((s, r) => s + r.points, 0)).toBe(expected);
      }),
    );
  });

  it("AC US8.3: paid − owed equals computeBalances over the same month's expenses", () => {
    fc.assert(
      fc.property(expensesArb, (e) => {
        const expenses = toExpenses(e);
        const report = monthlyReport({ members, month: MONTH, completions: [], expenses });
        const balances = computeBalances(
          ids,
          expenses.filter((x) => inMonth(x.date)),
        );
        for (const row of report.rows) expect(row.paid - row.owed).toBe(balances[row.memberId].balance);
      }),
    );
  });

  it("AC US8.4: total paid equals total owed, which equals the month's spending", () => {
    fc.assert(
      fc.property(expensesArb, (e) => {
        const expenses = toExpenses(e);
        const report = monthlyReport({ members, month: MONTH, completions: [], expenses });
        const spent = expenses.filter((x) => inMonth(x.date)).reduce((s, x) => s + x.total, 0);
        expect(report.rows.reduce((s, r) => s + r.paid, 0)).toBe(spent);
        expect(report.rows.reduce((s, r) => s + r.owed, 0)).toBe(spent);
      }),
    );
  });

  it("AC US8.5: every row's lines add up to its points, paid and owed, and only cover the month", () => {
    fc.assert(
      fc.property(completionsArb, expensesArb, (c, e) => {
        const report = monthlyReport({ members, month: MONTH, completions: toCompletions(c), expenses: toExpenses(e) });
        for (const row of report.rows) {
          expect(row.choreLines.reduce((s, l) => s + l.weight, 0)).toBe(row.points);
          expect(row.expenseLines.reduce((s, l) => s + l.paid, 0)).toBe(row.paid);
          expect(row.expenseLines.reduce((s, l) => s + l.owed, 0)).toBe(row.owed);
          for (const line of row.choreLines) expect(inMonth(line.doneOn)).toBe(true);
          for (const line of row.expenseLines) expect(inMonth(line.date)).toBe(true);
        }
      }),
    );
  });

  it("is deterministic: the same input gives the same report", () => {
    fc.assert(
      fc.property(completionsArb, expensesArb, (c, e) => {
        const input = { members, month: MONTH, completions: toCompletions(c), expenses: toExpenses(e) };
        expect(monthlyReport(input)).toEqual(monthlyReport(input));
      }),
    );
  });
});
