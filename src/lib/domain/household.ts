import { DomainError } from "./errors";

export type Role = "admin" | "roommate";

export type Membership = { userId: string; role: Role };

/** Members are in join order, which is the tie-break order everywhere else (decision 3). */
export type Household = { name: string; members: Membership[] };

const MAX_NAME_LENGTH = 60;

export function createHousehold(rawName: string, creatorId: string): Household {
  const name = rawName.trim();
  if (name === "" || name.length > MAX_NAME_LENGTH) {
    throw new DomainError("INVALID_NAME", `A household name is 1–${MAX_NAME_LENGTH} characters.`);
  }
  return { name, members: [{ userId: creatorId, role: "admin" }] };
}

/** US1: whoever opens the invite link joins as a roommate, last in join order. */
export function joinHousehold(household: Household, userId: string): Household {
  return { ...household, members: [...household.members, { userId, role: "roommate" }] };
}
