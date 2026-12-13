import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Card } from "./Card";
import { CopyInvite } from "./CopyInvite";

describe("CopyInvite", () => {
  it("shows the absolute invite URL and copies it", async () => {
    const user = userEvent.setup();
    render(<CopyInvite path="/join/abc" />);
    const url = `${window.location.origin}/join/abc`;
    expect(screen.getByRole("textbox", { name: "Invite link" })).toHaveValue(url);
    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(screen.getByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe(url);
  });
});

describe("Card", () => {
  it("is a region named by its heading", () => {
    render(
      <Card title="Your balance">
        <p>ok</p>
      </Card>,
    );
    expect(screen.getByRole("region", { name: "Your balance" })).toHaveTextContent("ok");
  });
});
