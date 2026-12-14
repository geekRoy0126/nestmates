import type { Expense } from "@/lib/domain/balances";
import type { ChoreCompletion, DatedExpense } from "@/lib/domain/report";
import type { Chore, Member } from "@/lib/domain/types";

// Seed data until persistence (Prisma/Neon) is wired up — see CLAUDE.md "Tech stack".
export const demoMembers: Member[] = [
  { id: "m-alex", name: "Alex" },
  { id: "m-sam", name: "Sam" },
  { id: "m-kim", name: "Kim" },
];

export const demoChores: Chore[] = [
  { id: "c-bathroom", name: "Clean bathroom", weight: 3 },
  { id: "c-kitchen", name: "Wipe kitchen", weight: 2 },
  { id: "c-vacuum", name: "Vacuum", weight: 2 },
  { id: "c-trash", name: "Take out trash", weight: 1 },
];

export const DEMO_WEEKS = 4;

// One month of shared costs, one of each split mode (PRD US5).
export const demoExpenses: Expense[] = [
  {
    id: "e-rent",
    description: "Rent",
    paidBy: "m-alex",
    total: 270000,
    split: { mode: "shares", shares: { "m-alex": 2, "m-sam": 1, "m-kim": 1 } },
  },
  { id: "e-power", description: "Electricity", paidBy: "m-sam", total: 8737, split: { mode: "even" } },
  {
    id: "e-costco",
    description: "Costco run",
    paidBy: "m-kim",
    total: 15420,
    split: { mode: "exact", amounts: { "m-alex": 4210, "m-sam": 6000, "m-kim": 5210 } },
  },
  {
    id: "e-pizza",
    description: "Pizza night",
    paidBy: "m-sam",
    total: 4200,
    split: { mode: "even", among: ["m-sam", "m-kim"] },
  },
];

// US8 fairness report: the same month with dates, plus the chores each person actually did.
export const DEMO_REPORT_MONTH = "2026-11";

const demoExpenseDates: Record<string, string> = {
  "e-rent": "2026-11-01",
  "e-power": "2026-11-14",
  "e-costco": "2026-11-09",
  "e-pizza": "2026-11-21",
};
export const demoDatedExpenses: DatedExpense[] = demoExpenses.map((e) => ({ ...e, date: demoExpenseDates[e.id] }));

const weightOf = (choreId: string) => demoChores.find((c) => c.id === choreId)?.weight ?? 0;
const did = (memberId: string, choreId: string, doneOn: string): ChoreCompletion => ({
  choreId,
  memberId,
  weight: weightOf(choreId),
  doneOn,
});
export const demoCompletions: ChoreCompletion[] = [
  did("m-alex", "c-bathroom", "2026-11-02"),
  did("m-sam", "c-kitchen", "2026-11-03"),
  did("m-kim", "c-vacuum", "2026-11-04"),
  did("m-kim", "c-trash", "2026-11-05"),
  did("m-sam", "c-bathroom", "2026-11-09"),
  did("m-kim", "c-kitchen", "2026-11-10"),
  did("m-alex", "c-vacuum", "2026-11-12"),
  did("m-alex", "c-trash", "2026-11-13"),
  did("m-kim", "c-bathroom", "2026-11-16"),
  did("m-alex", "c-kitchen", "2026-11-18"),
  did("m-sam", "c-vacuum", "2026-11-19"),
  did("m-sam", "c-trash", "2026-11-20"),
  did("m-alex", "c-bathroom", "2026-11-23"),
  did("m-sam", "c-kitchen", "2026-11-24"),
  did("m-kim", "c-trash", "2026-11-27"),
];
