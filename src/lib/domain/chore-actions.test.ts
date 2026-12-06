import { describe, expect, it } from "vitest";
import { markDone, toTasks } from "./chore-actions";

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
});
