import type { Db } from "../db";

export async function createHouseholdFor(db: Db, userId: string, name: string): Promise<{ id: string }> {
  void db;
  void userId;
  void name;
  throw new Error("not implemented");
}
export const getHouseholdView = createHouseholdFor as unknown as (...a: unknown[]) => Promise<never>;
export const joinByInvite = getHouseholdView;
export const listHouseholdsFor = getHouseholdView;
export const removeMemberAs = getHouseholdView;
export const rotateInviteAs = getHouseholdView;
