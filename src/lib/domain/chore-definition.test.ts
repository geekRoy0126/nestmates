import { describe, expect, it } from "vitest";
import { defineChore } from "./chore-definition";
import { DomainError } from "./errors";

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (e) {
    if (e instanceof DomainError) return e.code;
    throw e;
  }
  return undefined;
}

describe("defineChore", () => {
  it("AC US2.1: a chore has a name, an integer weight 1–5 and a weekly frequency", () => {
    expect(defineChore({ id: "c1", name: "Bathroom", weight: 5 })).toEqual({
      id: "c1",
      name: "Bathroom",
      weight: 5,
      frequency: "weekly",
    });
  });

  it.each([0, -1, -5])("AC US2.2: weight %d is rejected", (weight) => {
    expect(codeOf(() => defineChore({ id: "c1", name: "Dishes", weight }))).toBe("INVALID_WEIGHT");
  });

  it.each([6, 100, 1.5, 2.0000001, Number.NaN])(
    "AC US2.3: weight %d is not an integer 1–5 and is rejected",
    (weight) => {
      expect(codeOf(() => defineChore({ id: "c1", name: "Dishes", weight }))).toBe("INVALID_WEIGHT");
    },
  );

  it.each(["", "   "])("AC US2.4: blank name %j is rejected", (name) => {
    expect(codeOf(() => defineChore({ id: "c1", name, weight: 2 }))).toBe("INVALID_NAME");
  });

  it("AC US2.4: a non-weekly frequency is rejected", () => {
    expect(codeOf(() => defineChore({ id: "c1", name: "Dishes", weight: 2, frequency: "daily" }))).toBe(
      "INVALID_FREQUENCY",
    );
  });

  it("AC US2.4: the name is trimmed and an explicit weekly frequency is accepted", () => {
    expect(defineChore({ id: "c1", name: "  Dishes ", weight: 2, frequency: "weekly" }).name).toBe("Dishes");
  });
});
