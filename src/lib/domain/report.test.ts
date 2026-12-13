import { describe, expect, it } from "vitest";

import { fairnessReport, type DatedExpense, type ReportInput } from "./report";

const memberIds = ["alex", "sam", "kim"];

const rent: DatedExpense = {
  id: "e-rent",
  description: "Rent",
  paidBy: "alex",
  total: 300000,
  split: { mode: "even" },
  date: "2026-12-01",
};
const pizza: DatedExpense = {
  id: "e-pizza",
  description: "Pizza",
  paidBy: "sam",
  total: 3001,
  split: { mode: "even", among: ["sam", "kim"] },
  date: "2026-12-20",
};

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

  it("AC US8.2: paid and owed come from that month's expenses", () => {
    const rows = fairnessReport(input({ expenses: [rent, pizza] }));
    expect(rows.map((r) => [r.memberId, r.paid, r.owed])).toEqual([
      ["alex", 300000, 100000],
      ["sam", 3001, 100000 + 1501],
      ["kim", 0, 100000 + 1500],
    ]);
  });

  it("AC US8.3: chores and expenses outside the month are ignored", () => {
    const rows = fairnessReport(
      input({
        month: "2026-12",
        completions: [
          { memberId: "sam", weight: 5, doneOn: "2026-11-30" },
          { memberId: "sam", weight: 2, doneOn: "2026-12-31" },
          { memberId: "sam", weight: 4, doneOn: "2027-01-01" },
        ],
        expenses: [{ ...rent, date: "2026-11-30" }, pizza, { ...pizza, id: "e-next", date: "2027-01-01" }],
      }),
    );
    const sam = rows.find((r) => r.memberId === "sam");
    expect(sam).toMatchObject({ effortPoints: 2, paid: 3001, owed: 1501 });
  });

  it("AC US8.4: every member gets a row, in join order, even with nothing that month", () => {
    expect(fairnessReport(input({ memberIds: ["kim", "alex", "sam"] }))).toEqual([
      { memberId: "kim", effortPoints: 0, effortShare: 0, paid: 0, owed: 0 },
      { memberId: "alex", effortPoints: 0, effortShare: 0, paid: 0, owed: 0 },
      { memberId: "sam", effortPoints: 0, effortShare: 0, paid: 0, owed: 0 },
    ]);
  });

  it("AC US8.5 (assumed): a malformed month is rejected (INVALID_MONTH)", () => {
    for (const month of ["2026-13", "2026-1", "26-12", "2026-00", "december"]) {
      expect(() => fairnessReport(input({ month }))).toThrow(expect.objectContaining({ code: "INVALID_MONTH" }));
    }
  });

  it("AC US8.6 (assumed): each row says its share of the month's effort as a whole percent", () => {
    const rows = fairnessReport(
      input({
        completions: [
          { memberId: "alex", weight: 4, doneOn: "2026-12-01" },
          { memberId: "kim", weight: 2, doneOn: "2026-12-02" },
        ],
      }),
    );
    // 66.7 / 0 / 33.3 → whole percents that still add up to 100 (leftover point to the largest remainder).
    expect(rows.map((r) => r.effortShare)).toEqual([67, 0, 33]);
  });

  it("AC US8.7 (assumed): a completion or payer outside the household is rejected (UNKNOWN_MEMBER), as in US6", () => {
    const stranger = [{ memberId: "zed", weight: 1, doneOn: "2026-12-01" }];
    expect(() => fairnessReport(input({ completions: stranger }))).toThrow(
      expect.objectContaining({ code: "UNKNOWN_MEMBER" }),
    );
    expect(() => fairnessReport(input({ expenses: [{ ...rent, paidBy: "zed" }] }))).toThrow(
      expect.objectContaining({ code: "UNKNOWN_MEMBER" }),
    );
  });
});
