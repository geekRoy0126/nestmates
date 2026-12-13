import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { makeUser, resetDb, testDb } from "../test-db";
import {
  acceptSwapAs,
  archiveChoreAs,
  defineChoreAs,
  getWeekAs,
  listChoresAs,
  markDoneAs,
  requestSwapAs,
  setAwayAs,
} from "./chores";
import { createHouseholdFor, getHouseholdView, joinByInvite } from "./households";

const db = testDb();
beforeEach(() => resetDb(db));
afterAll(() => db.$disconnect());

const W1 = "2026-12-07";
const W2 = "2026-12-14";

async function household() {
  const alex = await makeUser(db, "Alex");
  const sam = await makeUser(db, "Sam");
  const { id } = await createHouseholdFor(db, alex.id, "Home");
  await joinByInvite(db, sam.id, (await getHouseholdView(db, alex.id, id)).inviteToken!);
  return { id, alex, sam };
}

describe("chores service (US2–US4, integration)", () => {
  it("only the admin defines chores, with the US2 weight rule", async () => {
    const { id, alex, sam } = await household();
    await defineChoreAs(db, alex.id, id, { name: "Bathroom", weight: 3 });
    await expect(defineChoreAs(db, sam.id, id, { name: "Trash", weight: 1 })).rejects.toMatchObject({
      code: "NOT_ADMIN",
    });
    await expect(defineChoreAs(db, alex.id, id, { name: "Trash", weight: 0 })).rejects.toMatchObject({
      code: "INVALID_WEIGHT",
    });
    expect((await listChoresAs(db, sam.id, id)).map((c) => [c.name, c.weight])).toEqual([["Bathroom", 3]]);
  });

  it("generates a week once, balances points across weeks, and keeps it stable on reload", async () => {
    const { id, alex, sam } = await household();
    await defineChoreAs(db, alex.id, id, { name: "Bathroom", weight: 3 });
    await defineChoreAs(db, alex.id, id, { name: "Trash", weight: 1 });

    const w1 = await getWeekAs(db, sam.id, id, W1);
    expect(w1.tasks.map((t) => [t.choreName, t.memberName])).toEqual([
      ["Bathroom", "Alex"],
      ["Trash", "Sam"],
    ]);
    expect(w1.tasks[0].reason).toContain("fewest points");
    expect(await getWeekAs(db, alex.id, id, W1)).toEqual(w1);

    // Week 2 carries points forward: Alex has 3, Sam 1 → Sam gets the bathroom.
    const w2 = await getWeekAs(db, alex.id, id, W2);
    expect(w2.tasks.map((t) => [t.choreName, t.memberName])).toEqual([
      ["Bathroom", "Sam"],
      ["Trash", "Alex"],
    ]);
  });

  it("an away member is skipped; everyone away flags the chore unassigned", async () => {
    const { id, alex, sam } = await household();
    await defineChoreAs(db, alex.id, id, { name: "Bathroom", weight: 3 });
    await setAwayAs(db, alex.id, id, W1, true);
    expect((await getWeekAs(db, alex.id, id, W1)).tasks[0].memberName).toBe("Sam");
    await setAwayAs(db, sam.id, id, W1, true);
    const week = await getWeekAs(db, alex.id, id, W1);
    expect(week.tasks[0]).toMatchObject({ memberId: null, reason: "nobody available" });
    expect(week.away.sort()).toEqual([alex.id, sam.id].sort());
  });

  it("marks own chore done (and only own), recording the day for the report", async () => {
    const { id, alex, sam } = await household();
    const chore = await defineChoreAs(db, alex.id, id, { name: "Bathroom", weight: 3 });
    await getWeekAs(db, alex.id, id, W1);
    await expect(markDoneAs(db, sam.id, id, W1, chore.id, "2026-12-08")).rejects.toMatchObject({
      code: "NOT_ASSIGNEE",
    });
    await markDoneAs(db, alex.id, id, W1, chore.id, "2026-12-08");
    expect((await getWeekAs(db, sam.id, id, W1)).tasks[0]).toMatchObject({ done: true, doneOn: "2026-12-08" });
  });

  it("a swap needs the other member's acceptance", async () => {
    const { id, alex, sam } = await household();
    const bath = await defineChoreAs(db, alex.id, id, { name: "Bathroom", weight: 3 });
    const trash = await defineChoreAs(db, alex.id, id, { name: "Trash", weight: 1 });
    await getWeekAs(db, alex.id, id, W1);
    const swap = await requestSwapAs(db, alex.id, id, W1, { choreId: bath.id, targetChoreId: trash.id });
    expect((await getWeekAs(db, alex.id, id, W1)).swaps).toMatchObject([{ id: swap.id, status: "pending" }]);
    await expect(acceptSwapAs(db, alex.id, id, swap.id)).rejects.toMatchObject({ code: "NOT_SWAP_TARGET" });
    await acceptSwapAs(db, sam.id, id, swap.id);
    const week = await getWeekAs(db, alex.id, id, W1);
    expect(week.tasks.map((t) => [t.choreName, t.memberName])).toEqual([
      ["Bathroom", "Sam"],
      ["Trash", "Alex"],
    ]);
    await expect(acceptSwapAs(db, sam.id, id, swap.id)).rejects.toMatchObject({ code: "SWAP_NOT_PENDING" });
  });

  it("archived chores are not scheduled in later weeks", async () => {
    const { id, alex } = await household();
    const bath = await defineChoreAs(db, alex.id, id, { name: "Bathroom", weight: 3 });
    await defineChoreAs(db, alex.id, id, { name: "Trash", weight: 1 });
    await archiveChoreAs(db, alex.id, id, bath.id);
    expect((await getWeekAs(db, alex.id, id, W1)).tasks.map((t) => t.choreName)).toEqual(["Trash"]);
  });
});
