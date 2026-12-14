import { computeBalances, type Balance, type Expense } from "@/lib/domain/balances";
import { DomainError } from "@/lib/domain/errors";
import { monthlyReport, type ChoreLine, type ReportRow } from "@/lib/domain/report";
import { settleUp, type Transfer } from "@/lib/domain/settle";
import { splitExpense, type SplitRule } from "@/lib/domain/split";
import { expenseInputSchema, splitRuleSchema, type ExpenseInput } from "@/lib/validation";

import type { Db } from "../db";
import { loadAs } from "./households";

export type ExpenseView = Expense & { date: string; createdById: string; isPayment: boolean };

export type Ledger = {
  members: { id: string; name: string }[];
  expenses: ExpenseView[];
  balances: Record<string, Balance>;
  plan: Transfer[];
};

function invalid(message: string): never {
  throw new DomainError("INVALID_AMOUNT", message);
}

export async function addExpenseAs(
  db: Db,
  actorId: string,
  householdId: string,
  raw: ExpenseInput,
  options: { isPayment?: boolean } = {},
): Promise<{ id: string }> {
  const { household } = await loadAs(db, actorId, householdId);
  const parsed = expenseInputSchema.safeParse(raw);
  if (!parsed.success) invalid(parsed.error.issues[0]?.message ?? "Invalid expense.");
  const input = parsed.data;
  const memberIds = household.members.map((m) => m.userId);
  if (!memberIds.includes(input.paidById)) {
    throw new DomainError("UNKNOWN_MEMBER", "The payer must be a household member.");
  }
  // "Even among everyone" is frozen to today's members, so someone who joins later doesn't inherit old bills.
  const split: SplitRule =
    input.split.mode === "even" && !input.split.among ? { mode: "even", among: memberIds } : input.split;
  splitExpense({ total: input.totalCents, split }, memberIds); // US5 validation: members only, sums, shares
  return db.expense.create({
    data: {
      householdId,
      description: input.description,
      paidById: input.paidById,
      totalCents: input.totalCents,
      date: input.date,
      split,
      isPayment: options.isPayment ?? false,
      createdById: actorId,
    },
    select: { id: true },
  });
}

export async function deleteExpenseAs(db: Db, actorId: string, householdId: string, expenseId: string) {
  const { membership } = await loadAs(db, actorId, householdId);
  const row = await db.expense.findFirst({ where: { id: expenseId, householdId }, select: { createdById: true } });
  if (!row) throw new DomainError("UNKNOWN_EXPENSE", "That expense is not in this household.");
  if (row.createdById !== actorId && membership.role !== "admin") {
    throw new DomainError("NOT_ADMIN", "Only whoever logged an expense, or the admin, can delete it.");
  }
  await db.expense.delete({ where: { id: expenseId } });
}

async function readExpenses(db: Db, householdId: string): Promise<ExpenseView[]> {
  const rows = await db.expense.findMany({ where: { householdId }, orderBy: [{ date: "asc" }, { createdAt: "asc" }] });
  return rows.map((r) => ({
    id: r.id,
    description: r.description,
    paidBy: r.paidById,
    total: r.totalCents,
    date: r.date,
    createdById: r.createdById,
    isPayment: r.isPayment,
    split: splitRuleSchema.parse(r.split), // never trust a JSON column's shape
  }));
}

/** Current members in join order, then anyone who has left but still appears in an expense. */
function ledgerMembers(members: { userId: string; name: string }[], expenses: ExpenseView[]) {
  const list = members.map((m) => ({ id: m.userId, name: m.name }));
  const known = new Set(list.map((m) => m.id));
  for (const e of expenses) {
    const ids = [
      e.paidBy,
      ...(e.split.mode === "even"
        ? (e.split.among ?? [])
        : Object.keys(e.split.mode === "shares" ? e.split.shares : e.split.amounts)),
    ];
    for (const id of ids) {
      if (!known.has(id)) {
        known.add(id);
        list.push({ id, name: "Former member" });
      }
    }
  }
  return list;
}

export async function getLedgerAs(db: Db, actorId: string, householdId: string): Promise<Ledger> {
  const { household } = await loadAs(db, actorId, householdId);
  const expenses = await readExpenses(db, householdId);
  const members = ledgerMembers(household.members, expenses);
  const ids = members.map((m) => m.id);
  const balances = computeBalances(ids, expenses);
  const plan = settleUp(Object.fromEntries(ids.map((id) => [id, balances[id].balance])));
  return { members, expenses, balances, plan };
}

/** A settle-up payment is an expense the payer covers entirely for the payee — so balances stay explainable. */
export async function recordPaymentAs(
  db: Db,
  actorId: string,
  householdId: string,
  input: { toId: string; amountCents: number; date: string },
): Promise<{ id: string }> {
  const { household } = await loadAs(db, actorId, householdId);
  const to = household.members.find((m) => m.userId === input.toId);
  if (!to || input.toId === actorId) throw new DomainError("UNKNOWN_MEMBER", "Pick another household member.");
  return addExpenseAs(
    db,
    actorId,
    householdId,
    {
      description: `Payment to ${to.name}`,
      paidById: actorId,
      totalCents: input.amountCents,
      date: input.date,
      split: { mode: "exact", amounts: { [input.toId]: input.amountCents } },
    },
    { isPayment: true },
  );
}

export type ReportView = {
  month: string;
  rows: (Omit<ReportRow, "choreLines"> & { name: string; choreLines: (ChoreLine & { choreName: string })[] })[];
};

/** US8 for an admin: Qingyu's `monthlyReport` over stored completions and spending (settle-up payments excluded). */
export async function reportAs(db: Db, actorId: string, householdId: string, month: string): Promise<ReportView> {
  const { household } = await loadAs(db, actorId, householdId, "admin");
  const [expenses, done, chores] = await Promise.all([
    readExpenses(db, householdId),
    db.choreAssignment.findMany({
      // The domain filters by month (and validates it); the DB only narrows to finished chores.
      where: { householdId, done: true, userId: { not: null } },
      select: { userId: true, choreId: true, weight: true, doneOn: true },
    }),
    db.chore.findMany({ where: { householdId }, select: { id: true, name: true } }),
  ]);
  const members = ledgerMembers(household.members, expenses);
  const completions = done
    .filter((d) => members.some((m) => m.id === d.userId))
    .map((d) => ({ choreId: d.choreId, memberId: d.userId!, weight: d.weight, doneOn: d.doneOn! }));
  // Settle-up payments move balances but are not household spending (found in the browser, see money.int.test).
  const spending = expenses.filter((e) => !e.isPayment);
  const report = monthlyReport({ members, month, completions, expenses: spending });
  const nameOf = new Map(members.map((m) => [m.id, m.name]));
  const choreName = new Map(chores.map((c) => [c.id, c.name]));
  return {
    month: report.month,
    rows: report.rows.map((r) => ({
      ...r,
      name: nameOf.get(r.memberId)!,
      choreLines: r.choreLines.map((l) => ({ ...l, choreName: choreName.get(l.choreId) ?? "Removed chore" })),
    })),
  };
}
