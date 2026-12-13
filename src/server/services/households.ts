import { randomBytes } from "node:crypto";

import { DomainError } from "@/lib/domain/errors";
import {
  createHousehold,
  householdReadiness,
  joinHousehold,
  removeMember,
  requireRole,
  type Household,
  type Role,
} from "@/lib/domain/household";

import type { Db } from "../db";

export type MemberView = { userId: string; name: string; role: Role };

export type HouseholdView = {
  id: string;
  name: string;
  role: Role;
  members: MemberView[];
  /** Only the admin sees the invite secret. */
  inviteToken: string | null;
  readiness: { ready: boolean; reason: string };
};

/** 192 bits from the OS CSPRNG, base64url — invite links must not be guessable (OWASP A01/A07). */
function newInviteToken(): string {
  return randomBytes(24).toString("base64url");
}

type Loaded = { id: string; name: string; inviteToken: string; members: MemberView[] };

async function load(db: Pick<Db, "household">, householdId: string): Promise<Loaded | null> {
  const row = await db.household.findUnique({
    where: { id: householdId },
    include: { members: { orderBy: { joinOrder: "asc" }, include: { user: { select: { name: true } } } } },
  });
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    inviteToken: row.inviteToken,
    members: row.members.map((m) => ({ userId: m.userId, name: m.user.name, role: m.role })),
  };
}

function toDomain(h: Loaded): Household {
  return { name: h.name, members: h.members.map(({ userId, role }) => ({ userId, role })) };
}

/**
 * Load a household *as* a user and check their role in it. A missing household and a household the user is not in
 * give the same NOT_MEMBER error, so ids cannot be probed (OWASP A01, IDOR).
 */
export async function loadAs(db: Db, userId: string, householdId: string, role: Role = "roommate") {
  const h = await load(db, householdId);
  if (!h) throw new DomainError("NOT_MEMBER", "You are not a member of this household.");
  const membership = requireRole(toDomain(h), userId, role);
  return { household: h, membership };
}

export async function createHouseholdFor(db: Db, userId: string, name: string): Promise<{ id: string }> {
  const h = createHousehold(name, userId);
  const row = await db.household.create({
    data: { name: h.name, inviteToken: newInviteToken(), members: { create: { userId, role: "admin" } } },
    select: { id: true },
  });
  return row;
}

export async function getHouseholdView(db: Db, userId: string, householdId: string): Promise<HouseholdView> {
  const { household, membership } = await loadAs(db, userId, householdId);
  return {
    id: household.id,
    name: household.name,
    role: membership.role,
    members: household.members,
    inviteToken: membership.role === "admin" ? household.inviteToken : null,
    readiness: householdReadiness(toDomain(household)),
  };
}

export async function listHouseholdsFor(db: Db, userId: string) {
  const rows = await db.membership.findMany({
    where: { userId },
    orderBy: { joinOrder: "asc" },
    include: { household: { select: { id: true, name: true, _count: { select: { members: true } } } } },
  });
  return rows.map((m) => ({
    id: m.household.id,
    name: m.household.name,
    role: m.role,
    memberCount: m.household._count.members,
  }));
}

export async function joinByInvite(db: Db, userId: string, token: string): Promise<{ id: string }> {
  // Serializable so two people opening the link at once cannot push a household past 8 members.
  return db.$transaction(
    async (tx) => {
      const row = await tx.household.findUnique({ where: { inviteToken: token }, select: { id: true } });
      if (!row) throw new DomainError("INVALID_INVITE", "This invite link is not valid any more. Ask for a new one.");
      const h = (await load(tx, row.id))!;
      joinHousehold(toDomain(h), userId); // validates: duplicate, full
      await tx.membership.create({ data: { householdId: row.id, userId, role: "roommate" } });
      return { id: row.id };
    },
    { isolationLevel: "Serializable" },
  );
}

export async function removeMemberAs(db: Db, actorId: string, householdId: string, userId: string): Promise<void> {
  const { household } = await loadAs(db, actorId, householdId, "admin");
  removeMember(toDomain(household), actorId, userId); // validates
  await db.membership.delete({ where: { householdId_userId: { householdId, userId } } });
}

export async function rotateInviteAs(db: Db, actorId: string, householdId: string): Promise<void> {
  await loadAs(db, actorId, householdId, "admin");
  await db.household.update({ where: { id: householdId }, data: { inviteToken: newInviteToken() } });
}

/** What the join page shows before the user commits: name and size only, never the member list. */
export async function peekInvite(db: Db, token: string): Promise<{ name: string; memberCount: number } | null> {
  if (token.length < 16 || token.length > 64) return null;
  const row = await db.household.findUnique({
    where: { inviteToken: token },
    select: { name: true, _count: { select: { members: true } } },
  });
  return row ? { name: row.name, memberCount: row._count.members } : null;
}
