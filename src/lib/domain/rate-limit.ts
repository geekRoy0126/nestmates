/** PRD SEC1 (OWASP A07): at most 5 failed sign-ins per email in a rolling 15-minute window. */
export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export type SignInDecision = { allowed: true } | { allowed: false; retryAfterMs: number; reason: string };

/**
 * May this email try to sign in at `now`? `failureTimes` are the epoch-ms times of earlier failed attempts for the
 * email (any order). The clock is passed in so the rule stays pure (CLAUDE.md decision 3).
 */
export function signInDecision(_failureTimes: readonly number[], _now: number): SignInDecision {
  throw new Error("not implemented");
}
