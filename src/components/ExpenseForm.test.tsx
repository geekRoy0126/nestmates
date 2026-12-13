import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const addExpenseAction = vi.hoisted(() =>
  vi.fn(async (_state: unknown, _form: FormData) => ({ ok: "Expense added." })),
);
vi.mock("@/server/actions", () => ({ addExpenseAction }));

const { ExpenseForm } = await import("./ExpenseForm");

const members = [
  { id: "a", name: "Alex" },
  { id: "s", name: "Sam" },
];

describe("ExpenseForm (US5)", () => {
  it("defaults to an even split with everyone included and the current user as payer", () => {
    render(<ExpenseForm householdId="h" members={members} me="s" />);
    expect(screen.getByRole("radio", { name: "Evenly" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Include Alex" })).toBeChecked();
    expect(screen.getByRole("combobox", { name: "Paid by" })).toHaveValue("s");
  });

  it("switches inputs per split mode and submits the form fields the action parses", async () => {
    render(<ExpenseForm householdId="h" members={members} me="a" />);
    await userEvent.click(screen.getByRole("radio", { name: "By shares" }));
    expect(screen.getByRole("textbox", { name: "Alex shares" })).toHaveValue("1");
    await userEvent.click(screen.getByRole("radio", { name: "Exact amounts" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Sam amount" }), "4.50");
    await userEvent.type(screen.getByRole("textbox", { name: "What for" }), "Snacks");
    await userEvent.type(screen.getByRole("textbox", { name: "Amount ($)" }), "4.50");
    await userEvent.click(screen.getByRole("button", { name: "Add expense" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Expense added.");
    const form = addExpenseAction.mock.calls[0][1];
    expect(Object.fromEntries(form)).toMatchObject({
      householdId: "h",
      memberIds: '["a","s"]',
      mode: "exact",
      "exact:s": "4.50",
      description: "Snacks",
      amount: "4.50",
    });
  });
});
