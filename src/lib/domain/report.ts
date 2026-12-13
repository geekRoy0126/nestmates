import type { Expense } from "./balances";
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

export function fairnessReport(input: ReportInput): ReportRow[] {
  void input;
  throw new Error("not implemented");
}
