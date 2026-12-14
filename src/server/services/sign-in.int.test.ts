import bcrypt from "bcryptjs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { resetDb, testDb } from "../test-db";
import { verifyCredentials } from "./sign-in";

const db = testDb();
const NOW = Date.UTC(2026, 11, 13, 12, 0, 0);
const MIN = 60 * 1000;
const PASSWORD = "correct horse battery";
let hash = "";

beforeAll(async () => {
  hash = await bcrypt.hash(PASSWORD, 4); // low cost: the test is about counting, not hashing strength
});
beforeEach(async () => {
  await resetDb(db);
  await db.user.create({ data: { email: "sam@test.local", name: "Sam", passwordHash: hash } });
});
afterAll(() => db.$disconnect());

async function failTimes(email: string, n: number, start = NOW) {
  for (let i = 0; i < n; i++) {
    const r = await verifyCredentials(db, email, "wrong password!", start + i * 1000);
    expect(r).toEqual({ ok: false, reason: "invalid" });
  }
}

describe("verifyCredentials (SEC1, integration)", () => {
  it("signs in with the right password and refuses a wrong one", async () => {
    const ok = await verifyCredentials(db, "sam@test.local", PASSWORD, NOW);
    expect(ok).toMatchObject({ ok: true, user: { name: "Sam", email: "sam@test.local" } });
    expect(await verifyCredentials(db, "sam@test.local", "nope nope nope", NOW)).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("AC SEC1.1: after 5 wrong passwords even the right password is refused", async () => {
    await failTimes("sam@test.local", 5);
    const r = await verifyCredentials(db, "sam@test.local", PASSWORD, NOW + 10 * 1000);
    expect(r).toMatchObject({ ok: false, reason: "rate_limited" });
    // 15 minutes after the first failure the right password works again
    const later = await verifyCredentials(db, "sam@test.local", PASSWORD, NOW + 15 * MIN);
    expect(later.ok).toBe(true);
  });

  it("AC SEC1.2: a successful sign-in clears earlier failures", async () => {
    await failTimes("sam@test.local", 4);
    expect((await verifyCredentials(db, "sam@test.local", PASSWORD, NOW + 5000)).ok).toBe(true);
    await failTimes("sam@test.local", 4, NOW + 6000);
    expect((await verifyCredentials(db, "sam@test.local", PASSWORD, NOW + 20_000)).ok).toBe(true);
  });

  it("AC SEC1.3: an unknown email is limited the same way and gets the same answer", async () => {
    await failTimes("sam@test.local", 5);
    await failTimes("ghost@test.local", 5);
    const known = await verifyCredentials(db, "sam@test.local", "wrong password!", NOW + 10 * 1000);
    const unknown = await verifyCredentials(db, "ghost@test.local", "wrong password!", NOW + 10 * 1000);
    expect(known).toMatchObject({ ok: false, reason: "rate_limited" });
    expect(unknown).toEqual(known);
  });

  it("AC SEC1.5 (assumed): a burst of parallel guesses gets at most 5 password checks", async () => {
    const burst = await Promise.all(
      Array.from({ length: 20 }, (_, i) => verifyCredentials(db, "sam@test.local", `guess number ${i}`, NOW)),
    );
    expect(burst.filter((r) => !r.ok && r.reason === "invalid")).toHaveLength(5);
    expect(burst.filter((r) => !r.ok && r.reason === "rate_limited")).toHaveLength(15);
  });

  it("AC SEC1.6 (assumed): failures older than the window are pruned, and over-long emails are not stored", async () => {
    await db.signInFailure.create({ data: { email: "old@test.local", at: new Date(NOW - 60 * MIN) } });
    await verifyCredentials(db, `${"a".repeat(250)}@test.local`, "wrong password!", NOW);
    expect(await db.signInFailure.count()).toBe(0);
  });

  it("AC SEC1.4 (assumed): email is trimmed and lower-cased before counting", async () => {
    await failTimes("  SAM@test.local ", 3);
    await failTimes("Sam@Test.Local", 2, NOW + 5000);
    expect(await verifyCredentials(db, "sam@test.local", PASSWORD, NOW + 20_000)).toMatchObject({
      ok: false,
      reason: "rate_limited",
    });
  });
});
