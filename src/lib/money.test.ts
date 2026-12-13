import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { parseCents } from "./money";

describe("parseCents", () => {
  it("parses whole and decimal dollar amounts into integer cents", () => {
    expect(parseCents("12")).toBe(1200);
    expect(parseCents("12.5")).toBe(1250);
    expect(parseCents("0.07")).toBe(7);
    expect(parseCents(" $1,234.56 ")).toBe(123456);
  });

  it("is exact where float math is not (0.1 + 0.2 style inputs)", () => {
    expect(parseCents("0.29")).toBe(29); // 0.29 * 100 === 28.999999999999996 in floating point
    expect(parseCents("1.15")).toBe(115);
  });

  it("rejects anything that is not a non-negative amount with at most 2 decimals", () => {
    for (const bad of ["", "abc", "-5", "1.234", "1e3", "12.", ".5.5", "99999999"]) {
      expect(parseCents(bad)).toBeNull();
    }
  });

  it("round-trips every cent value up to $1M", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 99_999_999 }), (cents) => {
        const text = `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
        expect(parseCents(text)).toBe(cents);
      }),
    );
  });
});
