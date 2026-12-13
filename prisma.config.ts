import { existsSync } from "node:fs";

import { defineConfig } from "prisma/config";

// Local dev keeps DATABASE_URL in .env (git-ignored); CI and Vercel set it in the environment.
if (!process.env.DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
