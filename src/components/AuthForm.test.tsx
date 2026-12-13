import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({
  signInAction: vi.fn(async (_state: unknown, _form: FormData) => ({ error: "Wrong email or password." })),
  signUpAction: vi.fn(async (_state: unknown, _form: FormData) => undefined),
}));
vi.mock("@/server/actions", () => actions);
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams("next=/join/tok") }));

const { AuthForm } = await import("./AuthForm");

describe("AuthForm", () => {
  it("sign-in keeps ?next and shows a generic error (no account enumeration)", async () => {
    render(<AuthForm mode="signin" />);
    await userEvent.type(screen.getByLabelText("Email"), "a@b.test");
    await userEvent.type(screen.getByLabelText("Password"), "nope");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong email or password.");
    expect(Object.fromEntries(actions.signInAction.mock.calls[0][1])).toMatchObject({
      next: "/join/tok",
    });
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      "/signup?next=%2Fjoin%2Ftok",
    );
  });

  it("sign-up asks for a name and a 10+ character password", () => {
    render(<AuthForm mode="signup" />);
    expect(screen.getByLabelText("Name")).toBeRequired();
    expect(screen.getByLabelText("Password")).toHaveAttribute("minLength", "10");
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "new-password");
  });
});
