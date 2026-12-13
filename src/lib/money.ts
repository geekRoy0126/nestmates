import type { Cents } from "./domain/types";

const AMOUNT = /^(\d{1,6})(?:\.(\d{1,2}))?$/;

/**
 * Parse a user-typed dollar amount ("12", "12.5", "1,234.56") into integer cents without floating point:
 * the dollars and cents parts are read as separate integers (decision 2). Max $999,999.99.
 */
export function parseCents(input: string): Cents | null {
  const cleaned = input.trim().replace(/^\$/, "").replaceAll(",", "");
  const match = AMOUNT.exec(cleaned);
  if (!match) return null;
  const [, dollars, fraction = ""] = match;
  return Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
}
