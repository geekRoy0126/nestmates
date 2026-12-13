import fc from "fast-check";
import { describe, expect, it } from "vitest";

import { MAX_FAILURES, signInDecision, WINDOW_MS } from "./rate-limit";

const NOW = Date.UTC(2026, 11, 13, 12, 0, 0);
// failures from 1 hour ago up to now
const failures = fc.array(fc.integer({ min: NOW - 4 * WINDOW_MS, max: NOW }), { maxLength: 20 });
const inWindow = (ts: number[]) => ts.filter((t) => NOW - t < WINDOW_MS).length;

describe("signInDecision properties (SEC1)", () => {
  it("blocks exactly when at least 5 failures are inside the window", () => {
    fc.assert(
      fc.property(failures, (ts) => {
        expect(signInDecision(ts, NOW).allowed).toBe(inWindow(ts) < MAX_FAILURES);
      }),
    );
  });

  it("a block always ends within 15 minutes, and is lifted at that moment", () => {
    fc.assert(
      fc.property(failures, (ts) => {
        const d = signInDecision(ts, NOW);
        if (d.allowed) return;
        expect(d.retryAfterMs).toBeGreaterThan(0);
        expect(d.retryAfterMs).toBeLessThanOrEqual(WINDOW_MS);
        expect(signInDecision(ts, NOW + d.retryAfterMs).allowed).toBe(true);
        expect(signInDecision(ts, NOW + d.retryAfterMs - 1).allowed).toBe(false);
      }),
    );
  });

  it("does not depend on the order of the failures", () => {
    fc.assert(
      fc.property(failures, (ts) => {
        expect(signInDecision([...ts].reverse(), NOW)).toEqual(signInDecision(ts, NOW));
      }),
    );
  });
});
