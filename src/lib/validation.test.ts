import { describe, expect, it } from "vitest";

import { expenseInputSchema, isoDateSchema, monthParam } from "./validation";

describe("validation (BUG1, issue #19)", () => {
  it("AC BUG1.1: isoDateSchema rejects dates that don't exist and accepts real ones, including leap days", () => {
    for (const impossible of ["2026-02-30", "2026-13-01", "2026-04-31", "2027-02-29", "2026-00-10"]) {
      const result = isoDateSchema.safeParse(impossible);
      expect(result.success, impossible).toBe(false);
      expect(result.error?.issues[0]?.message, impossible).toBe("Use a date like 2026-12-31.");
    }
    for (const real of ["2026-12-31", "2026-02-28", "2028-02-29", "2027-01-01"]) {
      expect(isoDateSchema.safeParse(real).success, real).toBe(true);
    }
  });

  it("AC BUG1.2: expenseInputSchema rejects an expense with an impossible date", () => {
    const expense = {
      description: "Groceries",
      paidById: "alex",
      totalCents: 4_200,
      split: { mode: "even" as const },
    };
    expect(expenseInputSchema.safeParse({ ...expense, date: "2026-02-28" }).success).toBe(true);
    expect(expenseInputSchema.safeParse({ ...expense, date: "2026-02-30" }).success).toBe(false);
  });
});

describe("monthParam (BUG2, issue #22)", () => {
  it("AC BUG2.1: monthParam accepts a real YYYY-MM and falls back for anything else", () => {
    for (const real of ["2026-01", "2026-12", "2027-06"]) expect(monthParam(real, "2026-12"), real).toBe(real);
    for (const bad of [undefined, "", "2026-13", "2026-00", "2026-1", "26-12", "2026-12-01", ["2026-11"]]) {
      expect(monthParam(bad, "2026-12"), String(bad)).toBe("2026-12");
    }
  });
});
