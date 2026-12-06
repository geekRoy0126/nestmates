import { describe, expect, it } from "vitest";
import { defineChore } from "./chore-definition";

describe("defineChore", () => {
  it("AC US2.1: a chore has a name, an integer weight 1–5 and a weekly frequency", () => {
    expect(defineChore({ id: "c1", name: "Bathroom", weight: 5 })).toEqual({
      id: "c1",
      name: "Bathroom",
      weight: 5,
      frequency: "weekly",
    });
  });
});
