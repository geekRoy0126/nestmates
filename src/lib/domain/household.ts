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

export function requireRole(household: Household, userId: string, role: Role): Membership {
  void household;
  void userId;
  void role;
  throw new Error("not implemented");
}
