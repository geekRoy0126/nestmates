import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { ChoreCompletion, DatedExpense } from "@/lib/domain/report";
import type { Chore, Member } from "@/lib/domain/types";

import { FairnessReport } from "./FairnessReport";

const members: Member[] = [
  { id: "alex", name: "Alex" },
  { id: "sam", name: "Sam" },
  { id: "kim", name: "Kim" },
];
const chores: Chore[] = [
  { id: "c-bathroom", name: "Clean bathroom", weight: 3 },
  { id: "c-trash", name: "Take out trash", weight: 1 },
];
const completions: ChoreCompletion[] = [
  { choreId: "c-bathroom", memberId: "alex", weight: 3, doneOn: "2026-11-03" },
  { choreId: "c-trash", memberId: "sam", weight: 1, doneOn: "2026-11-04" },
  { choreId: "c-trash", memberId: "sam", weight: 1, doneOn: "2026-12-01" },
];
const expenses: DatedExpense[] = [
  { id: "e1", description: "Groceries", paidBy: "alex", total: 9000, split: { mode: "even" }, date: "2026-11-02" },
];

const renderReport = () =>
  render(
    <FairnessReport members={members} chores={chores} month="2026-11" completions={completions} expenses={expenses} />,
  );

const rowFor = (name: string) => within(screen.getByRole("table")).getByRole("rowheader", { name }).closest("tr")!;

describe("FairnessReport", () => {
  it("names the month it covers", () => {
    renderReport();
    expect(screen.getByRole("heading", { name: "November 2026" })).toBeInTheDocument();
  });

  it("AC US8.1: has one row per member, in join order", () => {
    renderReport();
    const names = within(screen.getByRole("table"))
      .getAllByRole("rowheader")
      .map((cell) => cell.textContent);
    expect(names).toEqual(["Alex", "Sam", "Kim"]);
  });

  it("AC US8.2, US8.3: shows points, paid, owed and net for each member", () => {
    renderReport();
    const cells = (name: string) =>
      within(rowFor(name))
        .getAllByRole("cell")
        .map((cell) => cell.textContent);
    expect(cells("Alex")).toEqual(["3", "$90.00", "$30.00", "$60.00"]);
    expect(cells("Sam")).toEqual(["1", "$0.00", "$30.00", "−$30.00"]);
    expect(cells("Kim")).toEqual(["0", "$0.00", "$30.00", "−$30.00"]);
  });

  it("AC US8.5: explains each member's numbers line by line", () => {
    renderReport();
    const why = screen.getByRole("region", { name: "Why these numbers" });
    const alex = within(why).getByRole("listitem", { name: "Alex" });
    expect(alex).toHaveTextContent("Clean bathroom on 2026-11-03: 3 points");
    expect(alex).toHaveTextContent("Groceries on 2026-11-02: paid $90.00, share $30.00");
    expect(within(why).getByRole("listitem", { name: "Sam" })).toHaveTextContent(
      "Take out trash on 2026-11-04: 1 point",
    );
    expect(within(why).getByRole("listitem", { name: "Sam" })).not.toHaveTextContent("1 points");
    const kim = within(why).getByRole("listitem", { name: "Kim" });
    expect(kim).toHaveTextContent("No chores done this month");
  });
});
