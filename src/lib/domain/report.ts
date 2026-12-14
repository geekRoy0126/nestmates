import type { Expense } from "./balances";
import { DomainError } from "./errors";
import { splitExpense } from "./split";
import type { Cents, Member } from "./types";

/** A chore someone did. `weight` is copied when it's done, so later weight changes don't rewrite past months. */
export type ChoreCompletion = {
  choreId: string;
  memberId: string;
  weight: number;
  /** ISO date, `YYYY-MM-DD`. */
  doneOn: string;
};

/** An expense with the day it was paid (ISO `YYYY-MM-DD`). */
export type DatedExpense = Expense & { date: string };

/** One completion behind a member's points (CLAUDE.md decision 5: explainable). */
export type ChoreLine = { choreId: string; doneOn: string; weight: number };

/** One expense behind a member's paid/owed. */
export type ExpenseLine = { expenseId: string; description: string; date: string; paid: Cents; owed: Cents };

export type ReportRow = {
  memberId: string;
  points: number;
  paid: Cents;
  owed: Cents;
  choreLines: ChoreLine[];
  expenseLines: ExpenseLine[];
};

export type MonthlyReport = {
  month: string;
  rows: ReportRow[];
};

export type ReportInput = {
  members: readonly Member[];
  /** Calendar month, `YYYY-MM`. */
  month: string;
  completions: readonly ChoreCompletion[];
  expenses: readonly DatedExpense[];
};

const MONTH = /^(\d{4})-(\d{2})$/;
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

function checkMonth(month: string): void {
  const match = MONTH.exec(month);
  const m = match ? Number(match[2]) : 0;
  if (m < 1 || m > 12) throw new DomainError("INVALID_DATE", `"${month}" isn't a month like 2026-11.`);
}

/** A real calendar day in `YYYY-MM-DD` form. Date.UTC is pure (no clock), so determinism holds. */
function checkDay(date: string): void {
  const match = DAY.exec(date);
  if (match) {
    const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const parsed = new Date(Date.UTC(y, m - 1, d));
    if (parsed.getUTCFullYear() === y && parsed.getUTCMonth() === m - 1 && parsed.getUTCDate() === d) return;
  }
  throw new DomainError("INVALID_DATE", `"${date}" isn't a real date like 2026-11-03.`);
}

/** All input checks up front (US8.6), like `validate` in chores.ts, so the loops below only add things up. */
function validate({ members, month, completions, expenses }: ReportInput): void {
  checkMonth(month);
  const ids = new Set(members.map((m) => m.id));
  for (const completion of completions) {
    checkDay(completion.doneOn);
    if (!ids.has(completion.memberId)) {
      throw new DomainError("UNKNOWN_MEMBER", `${completion.memberId} is not in the household.`);
    }
  }
  for (const expense of expenses) {
    checkDay(expense.date);
    if (!ids.has(expense.paidBy)) throw new DomainError("UNKNOWN_MEMBER", `${expense.paidBy} is not in the household.`);
  }
}

/** US8: effort points done, money paid and money owed per member for one calendar month. */
export function monthlyReport(input: ReportInput): MonthlyReport {
  validate(input);
  const { members, month, completions, expenses } = input;
  const inMonth = (date: string) => date.startsWith(`${month}-`);
  const memberIds = members.map((m) => m.id);
  // One row per member in join order (US8.1). A Map, so ids like "constructor" are just ids.
  const rows = new Map<string, ReportRow>(
    memberIds.map((id) => [id, { memberId: id, points: 0, paid: 0, owed: 0, choreLines: [], expenseLines: [] }]),
  );

  for (const completion of completions) {
    const row = rows.get(completion.memberId);
    if (!row || !inMonth(completion.doneOn)) continue;
    row.points += completion.weight;
    row.choreLines.push({ choreId: completion.choreId, doneOn: completion.doneOn, weight: completion.weight });
  }

  for (const expense of expenses) {
    if (!inMonth(expense.date)) continue;
    // The same split rules as the ledger (US5), so the report can never disagree with balances (US6).
    const parts = new Map(Object.entries(splitExpense(expense, memberIds)));
    for (const row of rows.values()) {
      const paid = row.memberId === expense.paidBy ? expense.total : 0;
      const owed = parts.get(row.memberId) ?? 0;
      if (paid === 0 && owed === 0) continue;
      row.paid += paid;
      row.owed += owed;
      row.expenseLines.push({
        expenseId: expense.id,
        description: expense.description,
        date: expense.date,
        paid,
        owed,
      });
    }
  }

  return { month, rows: [...rows.values()] };
}
