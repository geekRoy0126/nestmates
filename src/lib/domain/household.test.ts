import { describe, expect, it } from "vitest";

import {
  createHousehold,
  householdReadiness,
  joinHousehold,
  removeMember,
  requireRole,
} from "./household";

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

describe("joinHousehold", () => {
  it("AC US1.3: joining adds the user as a roommate at the end of join order", () => {
    const h = joinHousehold(joinHousehold(createHousehold("Home", "a"), "b"), "c");
    expect(h.members).toEqual([
      { userId: "a", role: "admin" },
      { userId: "b", role: "roommate" },
      { userId: "c", role: "roommate" },
    ]);
  });

  it("AC US1.4: a ninth member cannot join (TOO_MANY_MEMBERS)", () => {
    let h = createHousehold("Home", "u0");
    for (let i = 1; i < 8; i++) h = joinHousehold(h, `u${i}`);
    expect(h.members).toHaveLength(8);
    expect(() => joinHousehold(h, "u8")).toThrow(expect.objectContaining({ code: "TOO_MANY_MEMBERS" }));
  });

  it("AC US1.5 (assumed): joining twice is rejected (DUPLICATE_MEMBER)", () => {
    const h = joinHousehold(createHousehold("Home", "a"), "b");
    expect(() => joinHousehold(h, "b")).toThrow(expect.objectContaining({ code: "DUPLICATE_MEMBER" }));
    expect(() => joinHousehold(h, "a")).toThrow(expect.objectContaining({ code: "DUPLICATE_MEMBER" }));
  });
});

describe("requireRole", () => {
  const h = joinHousehold(createHousehold("Home", "admin"), "mate");

  it("AC US1.6: requireRole rejects non-members (NOT_MEMBER) and roommates for admin actions (NOT_ADMIN)", () => {
    expect(requireRole(h, "admin", "admin")).toEqual({ userId: "admin", role: "admin" });
    expect(requireRole(h, "mate", "roommate")).toEqual({ userId: "mate", role: "roommate" });
    // Every member can do roommate things, the admin included (PRD roles table: "Everything a roommate can, plus").
    expect(requireRole(h, "admin", "roommate").role).toBe("admin");
    expect(() => requireRole(h, "mate", "admin")).toThrow(expect.objectContaining({ code: "NOT_ADMIN" }));
    expect(() => requireRole(h, "stranger", "roommate")).toThrow(expect.objectContaining({ code: "NOT_MEMBER" }));
  });
});

describe("householdReadiness", () => {
  it("AC US1.7: a household is ready only with 2+ members, and says why not", () => {
    const solo = createHousehold("Home", "a");
    expect(householdReadiness(solo)).toEqual({
      ready: false,
      reason: "Invite at least 1 more roommate — a household has 2–8 members.",
    });
    expect(householdReadiness(joinHousehold(solo, "b"))).toEqual({ ready: true, reason: "2 of 8 members." });
  });
});

describe("removeMember", () => {
  const h = joinHousehold(joinHousehold(createHousehold("Home", "admin"), "b"), "c");

  it("AC US1.8 (assumed): the admin removes a roommate; the admin cannot remove themselves (LAST_ADMIN)", () => {
    expect(removeMember(h, "admin", "b").members.map((m) => m.userId)).toEqual(["admin", "c"]);
    expect(() => removeMember(h, "b", "c")).toThrow(expect.objectContaining({ code: "NOT_ADMIN" }));
    expect(() => removeMember(h, "admin", "admin")).toThrow(expect.objectContaining({ code: "LAST_ADMIN" }));
    expect(() => removeMember(h, "admin", "zed")).toThrow(expect.objectContaining({ code: "NOT_MEMBER" }));
  });
});
