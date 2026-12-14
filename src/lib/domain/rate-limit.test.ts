import { describe, expect, it } from "vitest";

import { MAX_FAILURES, signInDecision, WINDOW_MS } from "./rate-limit";

const NOW = Date.UTC(2026, 11, 13, 12, 0, 0);
const MIN = 60 * 1000;

describe("signInDecision (SEC1)", () => {
  it("AC SEC1.1: fewer than 5 failures in the window are allowed", () => {
    expect(signInDecision([], NOW)).toEqual({ allowed: true });
    const four = [1, 2, 3, 4].map((m) => NOW - m * MIN);
    expect(signInDecision(four, NOW)).toEqual({ allowed: true });
  });

  it("AC SEC1.1: the 5th failure blocks until the oldest of them leaves the window", () => {
    // failures 10, 8, 6, 4, 2 minutes ago → the oldest leaves the window in 5 minutes
    const five = [10, 8, 6, 4, 2].map((m) => NOW - m * MIN);
    const decision = signInDecision(five, NOW);
    expect(decision).toMatchObject({ allowed: false, retryAfterMs: 5 * MIN });
    expect(MAX_FAILURES).toBe(5);
    expect(WINDOW_MS).toBe(15 * MIN);
  });

  it("AC SEC1.1: failures older than 15 minutes do not count", () => {
    const stale = [15, 16, 30, 60, 120].map((m) => NOW - m * MIN);
    expect(signInDecision([...stale, NOW - 1 * MIN], NOW)).toEqual({ allowed: true });
  });

  it("AC SEC1.3: the refusal says when to try again, in whole minutes rounded up", () => {
    // oldest counted failure was 10 min 30 s ago → 4 min 30 s left → "5 minutes"
    const five = [10.5, 8, 6, 4, 2].map((m) => NOW - m * MIN);
    expect(signInDecision(five, NOW)).toEqual({
      allowed: false,
      retryAfterMs: 4.5 * MIN,
      reason: "Too many sign-in attempts. Try again in 5 minutes.",
    });
    const almost = [14.99, 8, 6, 4, 2].map((m) => NOW - m * MIN);
    expect(signInDecision(almost, NOW)).toMatchObject({ reason: "Too many sign-in attempts. Try again in 1 minute." });
  });
});
