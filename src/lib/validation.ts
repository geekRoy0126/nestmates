import { z } from "zod";

/** Zod mirror of `SplitRule` (src/lib/domain/split.ts) — used for form input and for the JSON column on read. */
export const splitRuleSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("even"), among: z.array(z.string().min(1)).min(1).optional() }),
  z.object({ mode: z.literal("shares"), shares: z.record(z.string().min(1), z.number().int().positive()) }),
  z.object({ mode: z.literal("exact"), amounts: z.record(z.string().min(1), z.number().int().nonnegative()) }),
]);

export const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date like 2026-12-31.");

export const expenseInputSchema = z.object({
  description: z.string().trim().min(1, "Describe the expense.").max(80),
  paidById: z.string().min(1),
  totalCents: z.number().int().positive().max(99_999_999),
  date: isoDateSchema,
  split: splitRuleSchema,
});

export type ExpenseInput = z.infer<typeof expenseInputSchema>;
