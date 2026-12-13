import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { DomainError } from "./errors";
import { createHousehold, joinHousehold, MAX_MEMBERS, type Household } from "./household";

describe("household invariants (US1)", () => {
  it("any sequence of joins keeps ids unique, at most 8 members, and exactly one admin", () => {
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom("a", "b", "c", "d", "e", "f", "g", "h", "i", "j"), { maxLength: 30 }),
        (joins) => {
          let h: Household = createHousehold("Home", "creator");
          for (const id of joins) {
            try {
              h = joinHousehold(h, id);
            } catch (e) {
              // Rejections are expected (duplicate, full); anything else is a bug.
              expect(e).toBeInstanceOf(DomainError);
            }
          }
          const ids = h.members.map((m) => m.userId);
          expect(new Set(ids).size).toBe(ids.length);
          expect(ids.length).toBeLessThanOrEqual(MAX_MEMBERS);
          expect(h.members.filter((m) => m.role === "admin")).toEqual([{ userId: "creator", role: "admin" }]);
        },
      ),
    );
  });
});
