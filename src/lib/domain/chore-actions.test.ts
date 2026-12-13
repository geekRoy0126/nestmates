import { describe, expect, it } from "vitest";
import { acceptSwap, markDone, requestSwap, toTasks } from "./chore-actions";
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

  it("AC US4.9 (assumed): an unknown chore id is rejected (UNKNOWN_CHORE)", () => {
    expect(codeOf(() => markDone(tasks, "nope", "a"))).toBe("UNKNOWN_CHORE");
    expect(codeOf(() => requestSwap(tasks, { requesterId: "a", choreId: "nope", targetChoreId: "dish" }))).toBe(
      "UNKNOWN_CHORE",
    );
    expect(codeOf(() => requestSwap(tasks, { requesterId: "a", choreId: "bath", targetChoreId: "nope" }))).toBe(
      "UNKNOWN_CHORE",
    );
  });

  it("AC US4.2: marking someone else's chore done is rejected (NOT_ASSIGNEE)", () => {
    expect(codeOf(() => markDone(tasks, "bath", "b"))).toBe("NOT_ASSIGNEE");
  });
});

describe("requestSwap", () => {
  it("AC US4.3: a swap request is pending and changes no assignment", () => {
    const before = JSON.stringify(tasks);
    const swap = requestSwap(tasks, { requesterId: "a", choreId: "bath", targetChoreId: "dish" });
    expect(swap).toEqual({
      requesterId: "a",
      choreId: "bath",
      targetId: "b",
      targetChoreId: "dish",
      status: "pending",
    });
    expect(JSON.stringify(tasks)).toBe(before);
  });

  it("AC US4.4: the other member accepting exchanges the two assignees", () => {
    const swap = requestSwap(tasks, { requesterId: "a", choreId: "bath", targetChoreId: "dish" });
    const result = acceptSwap(tasks, swap, "b");
    expect(result.swap.status).toBe("accepted");
    expect(result.tasks.find((t) => t.choreId === "bath")?.memberId).toBe("b");
    expect(result.tasks.find((t) => t.choreId === "dish")?.memberId).toBe("a");
    expect(result.tasks.find((t) => t.choreId === "bath")?.reason).toMatch(/swap/i);
    expect(tasks.find((t) => t.choreId === "bath")?.memberId).toBe("a"); // input not mutated
  });

  it("AC US4.6 (assumed): a swap request must offer your own chore and ask for another member's (NOT_ASSIGNEE)", () => {
    // offering a chore that is not yours
    expect(codeOf(() => requestSwap(tasks, { requesterId: "a", choreId: "dish", targetChoreId: "bath" }))).toBe(
      "NOT_ASSIGNEE",
    );
    // asking for your own chore
    const own = toTasks([
      { choreId: "bath", memberId: "a", reason: "" },
      { choreId: "dish", memberId: "a", reason: "" },
    ]);
    expect(codeOf(() => requestSwap(own, { requesterId: "a", choreId: "bath", targetChoreId: "dish" }))).toBe(
      "NOT_ASSIGNEE",
    );
  });

  it("AC US4.7 (assumed): a done chore cannot be swapped (ALREADY_DONE)", () => {
    const doneMine = markDone(tasks, "bath", "a");
    expect(codeOf(() => requestSwap(doneMine, { requesterId: "a", choreId: "bath", targetChoreId: "dish" }))).toBe(
      "ALREADY_DONE",
    );
    const doneTheirs = markDone(tasks, "dish", "b");
    expect(codeOf(() => requestSwap(doneTheirs, { requesterId: "a", choreId: "bath", targetChoreId: "dish" }))).toBe(
      "ALREADY_DONE",
    );
  });

  it("AC US4.8 (assumed): a swap can be accepted only once (SWAP_NOT_PENDING)", () => {
    const swap = requestSwap(tasks, { requesterId: "a", choreId: "bath", targetChoreId: "dish" });
    const first = acceptSwap(tasks, swap, "b");
    expect(codeOf(() => acceptSwap(first.tasks, first.swap, "b"))).toBe("SWAP_NOT_PENDING");
  });

  it("AC US4.5: only the target can accept (NOT_SWAP_TARGET)", () => {
    const swap = requestSwap(tasks, { requesterId: "a", choreId: "bath", targetChoreId: "dish" });
    expect(codeOf(() => acceptSwap(tasks, swap, "a"))).toBe("NOT_SWAP_TARGET");
    expect(codeOf(() => acceptSwap(tasks, swap, "c"))).toBe("NOT_SWAP_TARGET");
  });
});
