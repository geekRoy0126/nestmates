// Mutation testing for the pure domain core (bonus: Stryker). The domain is where a surviving mutant means a
// money or fairness rule is untested. Run: npm run test:mutation  (report: reports/mutation/index.html)
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  testRunner: "vitest",
  vitest: { configFile: "vitest.domain.config.mts", related: false },
  mutate: ["src/lib/domain/**/*.ts", "!src/lib/domain/**/*.test.ts", "!src/lib/domain/types.ts"],
  reporters: ["clear-text", "progress", "html", "json"],
  htmlReporter: { fileName: "reports/mutation/index.html" },
  jsonReporter: { fileName: "reports/mutation/mutation.json" },
  thresholds: { high: 85, low: 70, break: 70 },
  coverageAnalysis: "perTest",
  concurrency: 4,
  tempDirName: ".stryker-tmp",
};

export default config;
