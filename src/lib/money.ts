import type { Cents } from "./domain/types";

/** Parse a user-typed dollar amount ("12", "12.5", "1,234.56") into integer cents without floating point. */
export function parseCents(input: string): Cents | null {
  void input;
  throw new Error("not implemented");
}
