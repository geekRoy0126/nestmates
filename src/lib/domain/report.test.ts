import { describe, expect, it } from "vitest";

import { fairnessReport, type ReportInput } from "./report";

const memberIds = ["alex", "sam", "kim"];

function input(partial: Partial<ReportInput>): ReportInput {
  return { memberIds, month: "2026-12", completions: [], expenses: [], ...partial };
}

describe("fairnessReport", () => {
  it("AC US8.1: effort points are the sum of weights of chores the member completed in the month", () => {
    const rows = fairnessReport(
      input({
        completions: [
          { memberId: "alex", weight: 3, doneOn: "2026-12-01" },
          { memberId: "alex", weight: 1, doneOn: "2026-12-08" },
          { memberId: "kim", weight: 2, doneOn: "2026-12-08" },
        ],
      }),
    );
    expect(rows.map((r) => [r.memberId, r.effortPoints])).toEqual([
      ["alex", 4],
      ["sam", 0],
      ["kim", 2],
    ]);
  });
});
