import { DomainError } from "./errors";

export type Role = "admin" | "roommate";

export type Membership = { userId: string; role: Role };

/** Members are in join order, which is the tie-break order everywhere else (decision 3). */
export type Household = { name: string; members: Membership[] };

const MAX_NAME_LENGTH = 60;
/** PRD US1: a household has 2–8 members. */
export const MIN_MEMBERS = 2;
export const MAX_MEMBERS = 8;

export function createHousehold(rawName: string, creatorId: string): Household {
  const name = rawName.trim();
  if (name === "" || name.length > MAX_NAME_LENGTH) {
    throw new DomainError("INVALID_NAME", `A household name is 1–${MAX_NAME_LENGTH} characters.`);
  }
  return { name, members: [{ userId: creatorId, role: "admin" }] };
}

/** US1: whoever opens the invite link joins as a roommate, last in join order. */
export function joinHousehold(household: Household, userId: string): Household {
  if (household.members.some((m) => m.userId === userId)) {
    throw new DomainError("DUPLICATE_MEMBER", "You are already a member of this household.");
  }
  if (household.members.length >= MAX_MEMBERS) {
    throw new DomainError("TOO_MANY_MEMBERS", `A household has at most ${MAX_MEMBERS} members.`);
  }
  return { ...household, members: [...household.members, { userId, role: "roommate" }] };
}

/**
 * Authorization rule for every server action (OWASP A01): the caller must belong to *this* household, and admin-only
 * actions need the admin role here — a user's role elsewhere is irrelevant because roles are per household.
 */
export function requireRole(household: Household, userId: string, role: Role): Membership {
  const membership = household.members.find((m) => m.userId === userId);
  if (!membership) throw new DomainError("NOT_MEMBER", "You are not a member of this household.");
  if (role === "admin" && membership.role !== "admin") {
    throw new DomainError("NOT_ADMIN", "Only the household admin can do this.");
  }
  return membership;
}

/** PRD lower bound: chores and bills need someone to share with, so the UI gates them on 2+ members. */
export function householdReadiness(household: Household): { ready: boolean; reason: string } {
  const count = household.members.length;
  if (count < MIN_MEMBERS) {
    const missing = MIN_MEMBERS - count;
    return {
      ready: false,
      reason: `Invite at least ${missing} more roommate — a household has ${MIN_MEMBERS}–${MAX_MEMBERS} members.`,
    };
  }
  return { ready: true, reason: `${count} of ${MAX_MEMBERS} members.` };
}

/** PRD: the admin can remove members. There is one admin, so the admin removing themselves would orphan the household. */
export function removeMember(household: Household, actorId: string, userId: string): Household {
  requireRole(household, actorId, "admin");
  const target = requireRole(household, userId, "roommate");
  if (target.role === "admin") {
    throw new DomainError("LAST_ADMIN", "The admin cannot be removed; the household would have no admin.");
  }
  return { ...household, members: household.members.filter((m) => m.userId !== userId) };
}
