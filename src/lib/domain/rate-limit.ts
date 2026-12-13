/** PRD SEC1 (OWASP A07): at most 5 failed sign-ins per email in a rolling 15-minute window. */
export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export type SignInDecision = { allowed: true } | { allowed: false; retryAfterMs: number; reason: string };

/**
 * May this email try to sign in at `now`? `failureTimes` are the epoch-ms times of earlier failed attempts for the
 * email (any order). The clock is passed in so the rule stays pure (CLAUDE.md decision 3).
 */
export function signInDecision(failureTimes: readonly number[], now: number): SignInDecision {
  const recent = failureTimes.filter((t) => t <= now && now - t < WINDOW_MS).sort((a, b) => a - b);
  if (recent.length < MAX_FAILURES) return { allowed: true };
  // Allowed again once fewer than MAX_FAILURES remain in the window, i.e. when this failure ages out.
  const unblocksAt = recent[recent.length - MAX_FAILURES]! + WINDOW_MS;
  const retryAfterMs = unblocksAt - now;
  return { allowed: false, retryAfterMs, reason: retryMessage(Math.ceil(retryAfterMs / 60_000)) };
}

/** Same wording for every email: whether the account exists is never revealed (SEC1.3). */
export function retryMessage(minutes: number): string {
  return `Too many sign-in attempts. Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
}
