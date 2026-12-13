import type { Expense } from "./balances";
import { DomainError } from "./errors";
import { splitExpense, splitShares } from "./split";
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

function rowOf(rows: Map<string, ReportRow>, memberId: string): ReportRow {
  const row = rows.get(memberId);
  if (!row) throw new DomainError("UNKNOWN_MEMBER", `${memberId} is not in the household.`);
  return row;
}

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export function fairnessReport({ memberIds, month, completions, expenses }: ReportInput): ReportRow[] {
  if (!MONTH.test(month)) throw new DomainError("INVALID_MONTH", `"${month}" is not a calendar month (YYYY-MM).`);
  const rows = new Map<string, ReportRow>(
    memberIds.map((memberId) => [memberId, { memberId, effortPoints: 0, effortShare: 0, paid: 0, owed: 0 }]),
  );
  for (const c of completions) {
    if (!inMonth(c.doneOn, month)) continue;
    rowOf(rows, c.memberId).effortPoints += c.weight;
  }
  for (const e of expenses) {
    if (!inMonth(e.date, month)) continue;
    rowOf(rows, e.paidBy).paid += e.total;
    // splitExpense already rejects participants outside memberIds (US5.4).
    for (const [id, part] of Object.entries(splitExpense(e, memberIds))) rowOf(rows, id).owed += part;
  }
  // Same largest-remainder rule as money (US5): whole percents that add up to exactly 100.
  const doers = Object.fromEntries(
    [...rows.values()].filter((r) => r.effortPoints > 0).map((r) => [r.memberId, r.effortPoints]),
  );
  if (Object.keys(doers).length > 0) {
    for (const [id, share] of Object.entries(splitShares(100, doers))) rowOf(rows, id).effortShare = share;
  }
  return [...rows.values()];
}
