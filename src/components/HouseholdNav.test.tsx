import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useParams: () => ({ householdId: "h1" }),
  usePathname: () => "/h/h1/money",
}));

const { HouseholdNav } = await import("./HouseholdNav");

describe("HouseholdNav", () => {
  it("links every tab to this household and marks the current page", () => {
    render(<HouseholdNav />);
    const nav = screen.getByRole("navigation", { name: "Household" });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/h/h1");
    expect(screen.getByRole("link", { name: "Bills" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Chores" })).not.toHaveAttribute("aria-current");
  });
});
