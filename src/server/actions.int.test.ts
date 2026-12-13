import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { makeUser, resetDb, testDb } from "./test-db";

// The actions read the DB through getDb(); point it at the test database before they load.
process.env.DATABASE_URL = process.env.DATABASE_URL_TEST;

const session = vi.hoisted(() => ({ user: { id: "", name: "", email: "" } }));
vi.mock("./session", () => ({ requireUser: async () => session.user, getCurrentUser: async () => session.user }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw Object.assign(new Error(`NEXT_REDIRECT ${to}`), { digest: `NEXT_REDIRECT;${to}` });
  },
}));
vi.mock("@/auth", () => ({ signIn: vi.fn(), signOut: vi.fn() }));
vi.mock("next-auth", () => ({ AuthError: class AuthError extends Error {} }));

const actions = await import("./actions");
const { getLedgerAs } = await import("./services/money");
const { getHouseholdView } = await import("./services/households");
const { getWeekAs } = await import("./services/chores");

const db = testDb();
beforeAll(() => resetDb(db));
beforeEach(() => resetDb(db));
afterAll(() => db.$disconnect());

function form(fields: Record<string, string>): FormData {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
}

async function asUser(name: string) {
  const u = await makeUser(db, name);
  session.user = { id: u.id, name: u.name, email: u.email };
  return u;
}

async function createHousehold(name = "Home"): Promise<string> {
  const err = await actions.createHouseholdAction(undefined, form({ name })).catch((e: Error) => e);
  const match = /NEXT_REDIRECT \/h\/(.+)$/.exec(String((err as Error).message));
  if (!match) throw new Error(`expected a redirect, got ${String(err)}`);
  return match[1];
}

describe("server actions (form boundary, integration)", () => {
  it("create → redirect; invalid name → form error, not an exception", async () => {
    await asUser("Alex");
    expect(await createHousehold("Maple")).toMatch(/\w+/);
    expect(await actions.createHouseholdAction(undefined, form({ name: "  " }))).toEqual({
      error: "A household name is 1–60 characters.",
    });
  });

  it("join via invite redirects to the household; a bad token is a form error", async () => {
    const alex = await asUser("Alex");
    const id = await createHousehold();
    const token = (await getHouseholdView(db, alex.id, id)).inviteToken!;
    await asUser("Sam");
    expect(await actions.joinAction(undefined, form({ token: "x".repeat(32) }))).toMatchObject({
      error: expect.stringContaining("not valid"),
    });
    await expect(actions.joinAction(undefined, form({ token }))).rejects.toThrow(`NEXT_REDIRECT /h/${id}`);
  });

  it("parses dollars to cents and all three split modes from the form", async () => {
    const alex = await asUser("Alex");
    const id = await createHousehold();
    const token = (await getHouseholdView(db, alex.id, id)).inviteToken!;
    const sam = await asUser("Sam");
    await expect(actions.joinAction(undefined, form({ token }))).rejects.toThrow();
    const memberIds = JSON.stringify([alex.id, sam.id]);
    const base = { householdId: id, memberIds, paidById: alex.id, date: "2026-12-05" };

    expect(
      await actions.addExpenseAction(
        undefined,
        form({ ...base, description: "Even", amount: "$10.01", mode: "even", [`include:${sam.id}`]: "on" }),
      ),
    ).toEqual({ ok: "Expense added." });
    expect(
      await actions.addExpenseAction(
        undefined,
        form({
          ...base,
          description: "Shares",
          amount: "30",
          mode: "shares",
          [`share:${alex.id}`]: "2",
          [`share:${sam.id}`]: "1",
        }),
      ),
    ).toEqual({ ok: "Expense added." });
    expect(
      await actions.addExpenseAction(
        undefined,
        form({
          ...base,
          description: "Exact",
          amount: "5",
          mode: "exact",
          [`exact:${alex.id}`]: "1.50",
          [`exact:${sam.id}`]: "3.50",
        }),
      ),
    ).toEqual({ ok: "Expense added." });

    const ledger = await getLedgerAs(db, alex.id, id);
    expect(ledger.expenses.map((e) => [e.description, e.total, e.split])).toEqual([
      ["Even", 1001, { mode: "even", among: [sam.id] }],
      ["Shares", 3000, { mode: "shares", shares: { [alex.id]: 2, [sam.id]: 1 } }],
      ["Exact", 500, { mode: "exact", amounts: { [alex.id]: 150, [sam.id]: 350 } }],
    ]);
    // Alex paid 1001 + 3000 + 500, owes 0 + 2000 + 150 → +2351; Sam the opposite.
    expect(ledger.balances[alex.id].balance).toBe(2351);
  });

  it("turns bad money input into messages", async () => {
    const alex = await asUser("Alex");
    const id = await createHousehold();
    const base = { householdId: id, memberIds: JSON.stringify([alex.id]), paidById: alex.id, description: "x" };
    expect(await actions.addExpenseAction(undefined, form({ ...base, amount: "12.345", mode: "even" }))).toEqual({
      error: "Enter an amount like 12.34.",
    });
    expect(
      await actions.addExpenseAction(
        undefined,
        form({ ...base, amount: "5", mode: "exact", [`exact:${alex.id}`]: "abc" }),
      ),
    ).toEqual({ error: '"abc" is not an amount like 12.34.' });
    expect(
      await actions.addExpenseAction(
        undefined,
        form({ ...base, amount: "5", mode: "exact", [`exact:${alex.id}`]: "4" }),
      ),
    ).toMatchObject({ error: expect.stringContaining("add up to") });
    expect(
      await actions.addExpenseAction(undefined, form({ ...base, amount: "5", mode: "even", date: "soon" })),
    ).toEqual({
      error: "Use a date like 2026-12-31.",
    });
  });

  it("chore actions: define, away, mark done, swap, archive — with domain errors as messages", async () => {
    const alex = await asUser("Alex");
    const id = await createHousehold();
    const token = (await getHouseholdView(db, alex.id, id)).inviteToken!;
    const sam = await asUser("Sam");
    await expect(actions.joinAction(undefined, form({ token }))).rejects.toThrow();

    expect(await actions.defineChoreAction(undefined, form({ householdId: id, name: "Dishes", weight: "2" }))).toEqual({
      error: "Only the household admin can do this.",
    });
    session.user = { id: alex.id, name: "Alex", email: "" };
    expect(await actions.defineChoreAction(undefined, form({ householdId: id, name: "Bath", weight: "3" }))).toEqual({
      ok: "Saved.",
    });
    await actions.defineChoreAction(undefined, form({ householdId: id, name: "Trash", weight: "1" }));
    expect(
      await actions.defineChoreAction(undefined, form({ householdId: id, name: "Big", weight: "9" })),
    ).toMatchObject({
      error: expect.stringContaining("weights are whole numbers"),
    });

    const week = "2026-12-09"; // a Wednesday: actions normalise to the Monday
    expect(await actions.setAwayAction(undefined, form({ householdId: id, week, away: "true" }))).toEqual({
      ok: "Week re-planned.",
    });
    let w = await getWeekAs(db, alex.id, id, "2026-12-07");
    expect(w.tasks.every((t) => t.memberId === sam.id)).toBe(true);
    await actions.setAwayAction(undefined, form({ householdId: id, week, away: "false" }));
    w = await getWeekAs(db, alex.id, id, "2026-12-07");
    const bath = w.tasks.find((t) => t.choreName === "Bath")!;
    const trash = w.tasks.find((t) => t.choreName === "Trash")!;
    expect(bath.memberId).toBe(alex.id);

    expect(
      await actions.requestSwapAction(
        undefined,
        form({ householdId: id, week, choreId: bath.choreId, targetChoreId: trash.choreId }),
      ),
    ).toEqual({ ok: "Swap requested." });
    const swapId = (await getWeekAs(db, alex.id, id, "2026-12-07")).swaps[0].id;
    expect(await actions.acceptSwapAction(undefined, form({ householdId: id, swapId }))).toMatchObject({
      error: expect.stringContaining("can accept"),
    });
    session.user = { id: sam.id, name: "Sam", email: "" };
    expect(await actions.acceptSwapAction(undefined, form({ householdId: id, swapId }))).toEqual({ ok: "Saved." });
    expect(await actions.markDoneAction(undefined, form({ householdId: id, week, choreId: bath.choreId }))).toEqual({
      ok: "Saved.",
    });
    expect(await actions.setAwayAction(undefined, form({ householdId: id, week, away: "true" }))).toEqual({
      ok: "Saved. This week has started, so the schedule stays as it is.",
    });

    session.user = { id: alex.id, name: "Alex", email: "" };
    expect(await actions.archiveChoreAction(undefined, form({ householdId: id, choreId: trash.choreId }))).toEqual({
      ok: "Saved.",
    });
  });

  it("admin actions and payments; malformed ids are rejected at the boundary", async () => {
    const alex = await asUser("Alex");
    const id = await createHousehold();
    const token = (await getHouseholdView(db, alex.id, id)).inviteToken!;
    const sam = await asUser("Sam");
    await expect(actions.joinAction(undefined, form({ token }))).rejects.toThrow();
    session.user = { id: alex.id, name: "Alex", email: "" };

    const base = { householdId: id, memberIds: JSON.stringify([alex.id, sam.id]), paidById: sam.id, mode: "even" };
    await actions.addExpenseAction(undefined, form({ ...base, description: "Pizza", amount: "20" }));
    expect(
      await actions.recordPaymentAction(undefined, form({ householdId: id, toId: sam.id, amountCents: "1000" })),
    ).toEqual({ ok: "Payment recorded." });
    expect((await getLedgerAs(db, alex.id, id)).plan).toEqual([]);

    const expenseId = (await getLedgerAs(db, alex.id, id)).expenses[0].id;
    expect(await actions.deleteExpenseAction(undefined, form({ householdId: id, expenseId }))).toEqual({
      ok: "Saved.",
    });

    expect(await actions.rotateInviteAction(undefined, form({ householdId: id }))).toEqual({
      ok: "New invite link created; the old one no longer works.",
    });
    expect(await actions.removeMemberAction(undefined, form({ householdId: id, userId: sam.id }))).toEqual({
      ok: "Saved.",
    });
    expect(await actions.removeMemberAction(undefined, form({ householdId: "", userId: sam.id }))).toMatchObject({
      error: expect.any(String),
    });
  });

  it("AC SEC1.3: sign-in shows the wait time when rate limited, and one message for any wrong credentials", async () => {
    const { signIn } = await import("@/auth");
    const { AuthError } = await import("next-auth");
    const fields = form({ email: "sam@test.local", password: "whatever-it-is" });

    vi.mocked(signIn).mockRejectedValueOnce(Object.assign(new AuthError(), { code: "rate_limited:5" }));
    expect(await actions.signInAction(undefined, fields)).toEqual({
      error: "Too many sign-in attempts. Try again in 5 minutes.",
    });

    vi.mocked(signIn).mockRejectedValueOnce(Object.assign(new AuthError(), { code: "credentials" }));
    expect(await actions.signInAction(undefined, fields)).toEqual({ error: "Wrong email or password." });
  });
});
