import { describe, expect, it } from "vitest";

import { createHousehold } from "./household";

describe("createHousehold", () => {
  it("AC US1.1: the creator is the first member and the admin", () => {
    const h = createHousehold("  Maple St 4B ", "u-ruoyu");
    expect(h).toEqual({ name: "Maple St 4B", members: [{ userId: "u-ruoyu", role: "admin" }] });
  });
});
