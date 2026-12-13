import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { makeUser, resetDb, testDb } from "../test-db";
import {
  createHouseholdFor,
  getHouseholdView,
  joinByInvite,
  listHouseholdsFor,
  removeMemberAs,
  rotateInviteAs,
} from "./households";

const db = testDb();
beforeEach(() => resetDb(db));
afterAll(() => db.$disconnect());

describe("households service (US1, integration)", () => {
  it("creates a household with the creator as admin and an unguessable invite token", async () => {
    const ruoyu = await makeUser(db, "Ruoyu");
    const { id } = await createHouseholdFor(db, ruoyu.id, "  Maple 4B ");
    const view = await getHouseholdView(db, ruoyu.id, id);
    expect(view.name).toBe("Maple 4B");
    expect(view.role).toBe("admin");
    expect(view.members).toEqual([{ userId: ruoyu.id, name: "Ruoyu", role: "admin" }]);
    expect(view.inviteToken).toMatch(/^[A-Za-z0-9_-]{32,}$/);
    expect(view.readiness.ready).toBe(false);
  });

  it("joins through the invite link as a roommate, in join order", async () => {
    const [a, b, c] = [await makeUser(db, "A"), await makeUser(db, "B"), await makeUser(db, "C")];
    const { id } = await createHouseholdFor(db, a.id, "Home");
    const token = (await getHouseholdView(db, a.id, id)).inviteToken!;
    await joinByInvite(db, b.id, token);
    await joinByInvite(db, c.id, token);
    const view = await getHouseholdView(db, c.id, id);
    expect(view.members.map((m) => [m.name, m.role])).toEqual([
      ["A", "admin"],
      ["B", "roommate"],
      ["C", "roommate"],
    ]);
    expect(view.inviteToken).toBeNull(); // roommates never see the invite secret
    expect(view.readiness.ready).toBe(true);
  });

  it("rejects bad invite tokens, duplicates and a ninth member", async () => {
    const admin = await makeUser(db, "Admin");
    const { id } = await createHouseholdFor(db, admin.id, "Home");
    const token = (await getHouseholdView(db, admin.id, id)).inviteToken!;
    await expect(joinByInvite(db, admin.id, "nope")).rejects.toMatchObject({ code: "INVALID_INVITE" });
    await expect(joinByInvite(db, admin.id, token)).rejects.toMatchObject({ code: "DUPLICATE_MEMBER" });
    for (let i = 0; i < 7; i++) await joinByInvite(db, (await makeUser(db, `U${i}`)).id, token);
    const ninth = await makeUser(db, "Ninth");
    await expect(joinByInvite(db, ninth.id, token)).rejects.toMatchObject({ code: "TOO_MANY_MEMBERS" });
  });

  it("hides other households: a non-member gets NOT_MEMBER, never the data (OWASP A01)", async () => {
    const owner = await makeUser(db, "Owner");
    const stranger = await makeUser(db, "Stranger");
    const { id } = await createHouseholdFor(db, owner.id, "Private");
    await expect(getHouseholdView(db, stranger.id, id)).rejects.toMatchObject({ code: "NOT_MEMBER" });
    await expect(getHouseholdView(db, stranger.id, "does-not-exist")).rejects.toMatchObject({ code: "NOT_MEMBER" });
    expect(await listHouseholdsFor(db, stranger.id)).toEqual([]);
    expect((await listHouseholdsFor(db, owner.id)).map((h) => [h.name, h.role])).toEqual([["Private", "admin"]]);
  });

  it("only the admin removes members or rotates the invite; rotating revokes the old link", async () => {
    const admin = await makeUser(db, "Admin");
    const mate = await makeUser(db, "Mate");
    const late = await makeUser(db, "Late");
    const { id } = await createHouseholdFor(db, admin.id, "Home");
    const oldToken = (await getHouseholdView(db, admin.id, id)).inviteToken!;
    await joinByInvite(db, mate.id, oldToken);

    await expect(rotateInviteAs(db, mate.id, id)).rejects.toMatchObject({ code: "NOT_ADMIN" });
    await expect(removeMemberAs(db, mate.id, id, admin.id)).rejects.toMatchObject({ code: "NOT_ADMIN" });

    await rotateInviteAs(db, admin.id, id);
    await expect(joinByInvite(db, late.id, oldToken)).rejects.toMatchObject({ code: "INVALID_INVITE" });

    await removeMemberAs(db, admin.id, id, mate.id);
    await expect(getHouseholdView(db, mate.id, id)).rejects.toMatchObject({ code: "NOT_MEMBER" });
  });
});
