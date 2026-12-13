import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { acceptSwap, markDone, requestSwap, toTasks } from "./chore-actions";

// 2–8 members (PRD US1), each chore assigned to one of them.
const tasksArb = fc
  .tuple(fc.integer({ min: 2, max: 8 }), fc.integer({ min: 2, max: 10 }))
  .chain(([memberCount, choreCount]) =>
    fc.array(fc.integer({ min: 0, max: memberCount - 1 }), { minLength: choreCount, maxLength: choreCount }),
  )
  .map((owners) => toTasks(owners.map((o, i) => ({ choreId: `c${i}`, memberId: `m${o}`, reason: "seed" }))));

describe("chore action invariants", () => {
  it("accepting a swap keeps every chore exactly once and only exchanges two assignees", () => {
    fc.assert(
      fc.property(tasksArb, fc.nat(), fc.nat(), (tasks, i, j) => {
        const mine = tasks[i % tasks.length]!;
        const others = tasks.filter((t) => t.memberId !== mine.memberId);
        fc.pre(others.length > 0);
        const theirs = others[j % others.length]!;

        const swap = requestSwap(tasks, {
          requesterId: mine.memberId!,
          choreId: mine.choreId,
          targetChoreId: theirs.choreId,
        });
        const after = acceptSwap(tasks, swap, theirs.memberId!).tasks;

        expect(after.map((t) => t.choreId)).toEqual(tasks.map((t) => t.choreId));
        expect([...after.map((t) => t.memberId)].sort()).toEqual([...tasks.map((t) => t.memberId)].sort());
        const changed = after.filter((t, k) => t.memberId !== tasks[k]!.memberId);
        expect(changed.map((t) => t.choreId).sort()).toEqual([mine.choreId, theirs.choreId].sort());
      }),
    );
  });

  it("marking done changes only that chore's done flag", () => {
    fc.assert(
      fc.property(tasksArb, fc.nat(), (tasks, i) => {
        const t = tasks[i % tasks.length]!;
        const after = markDone(tasks, t.choreId, t.memberId!);
        const withoutDone = (x: (typeof tasks)[number]) => ({
          choreId: x.choreId,
          memberId: x.memberId,
          reason: x.reason,
        });
        expect(after.map(withoutDone)).toEqual(tasks.map(withoutDone));
        expect(after.filter((x) => x.done).map((x) => x.choreId)).toEqual([t.choreId]);
      }),
    );
  });
});
