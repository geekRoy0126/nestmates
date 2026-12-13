import { defineConfig } from "vitest/config";

// Domain-only test run for Stryker: pure functions, node environment, no DB, no DOM.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: { include: ["src/lib/domain/**/*.test.ts"], environment: "node" },
});
