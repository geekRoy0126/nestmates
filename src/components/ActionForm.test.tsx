import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ActionForm } from "./ActionForm";

describe("ActionForm", () => {
  it("sends hidden fields and shows the domain error as an alert (decision 4)", async () => {
    const action = vi.fn(async (_: unknown, form: FormData) => ({ error: `No ${String(form.get("choreId"))}` }));
    render(<ActionForm action={action} submitLabel="Mark done" hidden={{ choreId: "c1" }} label="Mark" />);
    await userEvent.click(screen.getByRole("button", { name: "Mark done" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No c1");
  });

  it("shows confirmations only when asked to", async () => {
    const action = vi.fn(async () => ({ ok: "Saved." }));
    const { unmount } = render(<ActionForm action={action} submitLabel="Save" />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(action).toHaveBeenCalledOnce();
    expect(screen.queryByRole("status")).toBeNull();
    unmount();

    render(<ActionForm action={action} submitLabel="Save" showOk />);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Saved.");
  });
});
