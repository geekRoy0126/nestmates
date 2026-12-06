import { describe, expect, it } from "vitest";
import { markDone, toTasks } from "./chore-actions";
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

const tasks = toTasks([
  { choreId: "bath", memberId: "a", reason: "fewest points" },
  { choreId: "dish", memberId: "b", reason: "fewest points" },
]);

describe("markDone", () => {
  it("AC US4.1: a member marks their own chore done", () => {
    const next = markDone(tasks, "bath", "a");
    expect(next.find((t) => t.choreId === "bath")?.done).toBe(true);
    expect(next.find((t) => t.choreId === "dish")?.done).toBe(false);
    expect(tasks[0]?.done).toBe(false); // input not mutated
  });

  it("AC US4.2: marking someone else's chore done is rejected (NOT_ASSIGNEE)", () => {
    expect(codeOf(() => markDone(tasks, "bath", "b"))).toBe("NOT_ASSIGNEE");
  });
});
