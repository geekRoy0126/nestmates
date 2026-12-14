import { createDb, type Db } from "./db";

/** Integration tests run against DATABASE_URL_TEST (a throwaway DB, migrated with `prisma migrate deploy`). */
export function testDb(): Db {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) throw new Error("Set DATABASE_URL_TEST to run integration tests (see README).");
  return createDb(url);
}

export async function resetDb(db: Db): Promise<void> {
  await db.$executeRawUnsafe(
    'TRUNCATE "Expense", "SwapRequest", "AwayWeek", "ChoreAssignment", "Chore", "Membership", "Household", "User", "SignInFailure" CASCADE',
  );
}

let counter = 0;
export async function makeUser(db: Db, name: string) {
  counter += 1;
  return db.user.create({ data: { email: `${name.toLowerCase()}-${counter}@test.local`, name, passwordHash: "x" } });
}
