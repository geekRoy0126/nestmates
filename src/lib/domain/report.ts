import type { Expense } from "./balances";
import { splitExpense } from "./split";
import type { Cents } from "./types";

/** One chore marked done (US4) — its weight is the chore's effort points (US2). */
export type Completion = { memberId: string; weight: number; doneOn: string };

export type DatedExpense = Expense & { date: string };

export type ReportRow = {
  memberId: string;
  effortPoints: number;
  /** Whole-percent share of the month's effort points (0 when nobody did anything). */
  effortShare: number;
  paid: Cents;
  owed: Cents;
};

export type ReportInput = {
  memberIds: readonly string[];
  /** Calendar month, "YYYY-MM". */
  month: string;
  completions: readonly Completion[];
  expenses: readonly DatedExpense[];
};

/** US8: per member, effort done and money paid/owed. Owed reuses `splitExpense`, so it always agrees with US6. */
/** ISO dates sort and prefix-match as strings, so "in month" is a prefix check — no Date objects, no time zones. */
function inMonth(isoDate: string, month: string): boolean {
  return isoDate.startsWith(`${month}-`);
}

export function fairnessReport({ memberIds, month, completions, expenses }: ReportInput): ReportRow[] {
  const rows = new Map<string, ReportRow>(
    memberIds.map((memberId) => [memberId, { memberId, effortPoints: 0, effortShare: 0, paid: 0, owed: 0 }]),
  );
  for (const c of completions) {
    if (!inMonth(c.doneOn, month)) continue;
    const row = rows.get(c.memberId);
    if (row) row.effortPoints += c.weight;
  }
  for (const e of expenses) {
    if (!inMonth(e.date, month)) continue;
    const payer = rows.get(e.paidBy);
    if (payer) payer.paid += e.total;
    for (const [id, part] of Object.entries(splitExpense(e, memberIds))) {
      const row = rows.get(id);
      if (row) row.owed += part;
    }
  }
  return [...rows.values()];
}
