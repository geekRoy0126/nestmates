export type Role = "admin" | "roommate";

export type Membership = { userId: string; role: Role };

/** Members are in join order, which is the tie-break order everywhere else (decision 3). */
export type Household = { name: string; members: Membership[] };

export function createHousehold(name: string, creatorId: string): Household {
  return { name: name.trim(), members: [{ userId: creatorId, role: "admin" }] };
}
