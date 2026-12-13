import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";

export type Db = PrismaClient;

export function createDb(connectionString: string): Db {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

const globalForDb = globalThis as unknown as { nestmatesDb?: Db };

/** One client per server process; dev hot reload would otherwise open a new pool on every edit. */
export function getDb(): Db {
  if (!globalForDb.nestmatesDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set.");
    globalForDb.nestmatesDb = createDb(url);
  }
  return globalForDb.nestmatesDb;
}
