import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    tsconfigPaths: true, // resolves "@/..." from tsconfig.json
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: ["src/**/*.int.test.ts"],
          environment: "jsdom",
          setupFiles: ["./vitest.setup.ts"],
        },
      },
      {
        // Service layer against a real PostgreSQL (DATABASE_URL_TEST). Files share one DB, so they run serially.
        extends: true,
        test: {
          name: "integration",
          include: ["src/**/*.int.test.ts"],
          environment: "node",
          fileParallelism: false,
        },
      },
    ],
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts", "src/server/**/*.ts", "src/components/**/*.tsx"],
      // test-db.ts is a test helper; session/page-context/auth glue is covered by the Playwright E2E run instead.
      exclude: [
        "src/**/*.test.ts",
        "src/**/*.test.tsx",
        "src/generated/**",
        "src/server/test-db.ts",
        "src/server/session.ts",
        "src/server/page-context.ts",
      ],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 70,
        "src/lib/domain/**": { lines: 90, functions: 90, branches: 85 },
      },
    },
  },
});
