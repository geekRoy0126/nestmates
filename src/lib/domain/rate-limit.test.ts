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
});
