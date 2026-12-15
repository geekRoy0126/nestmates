import { z } from "zod";

import { isIsoDate } from "./dates";

/** Zod mirror of `SplitRule` (src/lib/domain/split.ts) — used for form input and for the JSON column on read. */
export const splitRuleSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("even"), among: z.array(z.string().min(1)).min(1).optional() }),
  z.object({ mode: z.literal("shares"), shares: z.record(z.string().min(1), z.number().int().positive()) }),
  z.object({ mode: z.literal("exact"), amounts: z.record(z.string().min(1), z.number().int().nonnegative()) }),
]);

/** A real calendar day as "YYYY-MM-DD": the shape alone would let 2026-02-30 through (BUG1, #19). */
export const isoDateSchema = z.string().refine(isIsoDate, "Use a date like 2026-12-31.");

export const expenseInputSchema = z.object({
  description: z.string().trim().min(1, "Describe the expense.").max(80),
  paidById: z.string().min(1),
  totalCents: z.number().int().positive().max(99_999_999),
  date: isoDateSchema,
  split: splitRuleSchema,
});

export type ExpenseInput = z.infer<typeof expenseInputSchema>;

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Use a month like 2026-12.");

/** A `?month=` query value as `YYYY-MM`, or `fallback` when it is missing or not a real month (BUG2, #22). */
export function monthParam(raw: unknown, fallback: string): string {
  const parsed = monthSchema.safeParse(raw);
  return parsed.success ? parsed.data : fallback;
}
