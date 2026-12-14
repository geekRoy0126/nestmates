import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { makeUser, resetDb, testDb } from "../test-db";
import { defineChoreAs, getWeekAs, markDoneAs } from "./chores";
import { createHouseholdFor, getHouseholdView, joinByInvite } from "./households";
import { addExpenseAs, deleteExpenseAs, getLedgerAs, recordPaymentAs, reportAs } from "./money";

const db = testDb();
beforeEach(() => resetDb(db));
afterAll(() => db.$disconnect());

async function household() {
  const alex = await makeUser(db, "Alex");
  const sam = await makeUser(db, "Sam");
  const kim = await makeUser(db, "Kim");
  const { id } = await createHouseholdFor(db, alex.id, "Home");
  const token = (await getHouseholdView(db, alex.id, id)).inviteToken!;
  await joinByInvite(db, sam.id, token);
  await joinByInvite(db, kim.id, token);
  return { id, alex, sam, kim };
}

describe("money service (US5–US8, integration)", () => {
  it("stores expenses in cents and explains balances that sum to zero (US5, US6)", async () => {
    const { id, alex, sam, kim } = await household();
    await addExpenseAs(db, sam.id, id, {
      description: "Groceries",
      paidById: alex.id,
      totalCents: 10000,
      date: "2026-12-03",
      split: { mode: "even" },
    });
    const ledger = await getLedgerAs(db, kim.id, id);
    expect(ledger.expenses).toHaveLength(1);
    const b = ledger.balances;
    expect([b[alex.id].balance, b[sam.id].balance, b[kim.id].balance]).toEqual([6666, -3333, -3333]);
    expect(Object.values(b).reduce((s, x) => s + x.balance, 0)).toBe(0);
    expect(b[alex.id].lines).toEqual([
      expect.objectContaining({ description: "Groceries", paid: 10000, owed: 3334, net: 6666 }),
    ]);
    expect(ledger.plan).toHaveLength(2);
  });

  it("rejects splits with non-members or amounts that do not add up (US5.4)", async () => {
    const { id, alex } = await household();
    const outsider = await makeUser(db, "Out");
    const base = { description: "x", paidById: alex.id, totalCents: 900, date: "2026-12-03" };
    await expect(
      addExpenseAs(db, alex.id, id, { ...base, split: { mode: "even", among: [outsider.id] } }),
    ).rejects.toMatchObject({ code: "UNKNOWN_MEMBER" });
    await expect(
      addExpenseAs(db, alex.id, id, { ...base, paidById: outsider.id, split: { mode: "even" } }),
    ).rejects.toMatchObject({ code: "UNKNOWN_MEMBER" });
    await expect(
      addExpenseAs(db, alex.id, id, { ...base, split: { mode: "exact", amounts: { [alex.id]: 100 } } }),
    ).rejects.toMatchObject({ code: "EXACT_MISMATCH" });
    await expect(addExpenseAs(db, outsider.id, id, { ...base, split: { mode: "even" } })).rejects.toMatchObject({
      code: "NOT_MEMBER",
    });
  });

  it("recording the settle-up payments brings every balance to zero (US7)", async () => {
    const { id, alex, sam, kim } = await household();
    await addExpenseAs(db, alex.id, id, {
      description: "Rent",
      paidById: alex.id,
      totalCents: 300000,
      date: "2026-12-01",
      split: { mode: "shares", shares: { [alex.id]: 2, [sam.id]: 1, [kim.id]: 1 } },
    });
    for (const t of (await getLedgerAs(db, alex.id, id)).plan) {
      await recordPaymentAs(db, t.from, id, { toId: t.to, amountCents: t.amount, date: "2026-12-02" });
    }
    const after = await getLedgerAs(db, alex.id, id);
    expect(Object.values(after.balances).map((b) => b.balance)).toEqual([0, 0, 0]);
    expect(after.plan).toEqual([]);
  });

  it("only the creator or the admin deletes an expense", async () => {
    const { id, alex, sam, kim } = await household();
    const e = await addExpenseAs(db, sam.id, id, {
      description: "Pizza",
      paidById: sam.id,
      totalCents: 3000,
      date: "2026-12-03",
      split: { mode: "even" },
    });
    await expect(deleteExpenseAs(db, kim.id, id, e.id)).rejects.toMatchObject({ code: "NOT_ADMIN" });
    await deleteExpenseAs(db, alex.id, id, e.id);
    expect((await getLedgerAs(db, sam.id, id)).expenses).toEqual([]);
  });

  it("the monthly fairness report is admin-only and combines chores and money (US8)", async () => {
    const { id, alex, sam } = await household();
    const chore = await defineChoreAs(db, alex.id, id, { name: "Bathroom", weight: 3 });
    await getWeekAs(db, alex.id, id, "2026-12-07");
    await markDoneAs(db, alex.id, id, "2026-12-07", chore.id, "2026-12-08");
    await addExpenseAs(db, sam.id, id, {
      description: "Power",
      paidById: sam.id,
      totalCents: 9000,
      date: "2026-12-10",
      split: { mode: "even" },
    });
    await expect(reportAs(db, sam.id, id, "2026-12")).rejects.toMatchObject({ code: "NOT_ADMIN" });
    const { rows } = await reportAs(db, alex.id, id, "2026-12");
    expect(rows.map((r) => [r.name, r.points, r.paid, r.owed])).toEqual([
      ["Alex", 3, 0, 3000],
      ["Sam", 0, 9000, 3000],
      ["Kim", 0, 0, 3000],
    ]);
    // US8.5: the lines behind the numbers, with the chore's name for the UI
    expect(rows[0]!.choreLines).toEqual([
      { choreId: chore.id, choreName: "Bathroom", doneOn: "2026-12-08", weight: 3 },
    ]);
    expect(rows[1]!.expenseLines).toMatchObject([{ description: "Power", paid: 9000, owed: 3000 }]);
  });

  it("settle-up payments move balances but are not spending in the fairness report (US8)", async () => {
    const { id, alex, sam } = await household();
    await addExpenseAs(db, sam.id, id, {
      description: "Power",
      paidById: sam.id,
      totalCents: 9000,
      date: "2026-12-10",
      split: { mode: "even" },
    });
    await recordPaymentAs(db, alex.id, id, { toId: sam.id, amountCents: 3000, date: "2026-12-11" });
    expect((await getLedgerAs(db, alex.id, id)).balances[alex.id].balance).toBe(0);
    const { rows } = await reportAs(db, alex.id, id, "2026-12");
    expect(rows.map((r) => [r.name, r.paid, r.owed])).toEqual([
      ["Alex", 0, 3000],
      ["Sam", 9000, 3000],
      ["Kim", 0, 3000],
    ]);
  });
});
