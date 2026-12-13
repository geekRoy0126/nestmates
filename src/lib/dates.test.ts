import { describe, expect, it } from "vitest";

import { addDays, isIsoDate, weekStartOf } from "./dates";

describe("dates", () => {
  it("weekStartOf returns the Monday of the week", () => {
    expect(weekStartOf("2026-12-13")).toBe("2026-12-07"); // Sunday → previous Monday
    expect(weekStartOf("2026-12-14")).toBe("2026-12-14"); // Monday → itself
    expect(weekStartOf("2027-01-01")).toBe("2026-12-28"); // across a year boundary
  });

  it("addDays moves across month and year boundaries", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
    expect(addDays("2026-03-02", -7)).toBe("2026-02-23");
  });

  it("isIsoDate accepts only real calendar dates", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-2-3")).toBe(false);
    expect(isIsoDate("yesterday")).toBe(false);
  });
});
