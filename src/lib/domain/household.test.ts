import { describe, expect, it } from "vitest";

import { createHousehold } from "./household";

describe("createHousehold", () => {
  it("AC US1.1: the creator is the first member and the admin", () => {
    const h = createHousehold("  Maple St 4B ", "u-ruoyu");
    expect(h).toEqual({ name: "Maple St 4B", members: [{ userId: "u-ruoyu", role: "admin" }] });
  });
});

describe("createHousehold validation", () => {
  it("AC US1.2: a blank or over-long name is rejected (INVALID_NAME)", () => {
    expect(() => createHousehold("   ", "u1")).toThrow(expect.objectContaining({ code: "INVALID_NAME" }));
    expect(() => createHousehold("x".repeat(61), "u1")).toThrow(expect.objectContaining({ code: "INVALID_NAME" }));
    expect(createHousehold("x".repeat(60), "u1").name).toHaveLength(60);
  });
});
