# Plan — SEC1 Rate-limit sign-in (issue #10)

PRD SEC1: 5 failures per email in 15 minutes → refuse until the oldest of them is 15 minutes old; success clears;
the refusal is the same for existing and unknown accounts. Closes the "no rate limiting on sign-in" gap in
`docs/security.md` (OWASP A07).

## Context
- `src/auth.ts` `authorize()` does the credential check inline (Zod, bcrypt, `DUMMY_HASH` for timing). It can only be
  tested through Auth.js, so the check moves into a service, `verifyCredentials`, that integration tests can call.
- The decision ("may this email try now?") is a pure rule over failure timestamps → domain, with the clock passed in
  (CLAUDE.md decision 3). Storage of failures is a new table, `SignInFailure`.
- Auth.js turns a thrown `CredentialsSignin` into an `AuthError`; its `code` survives to the server action, so a
  subclass with `code = "rate_limited"` lets `signInAction` show a different message. The `code` never says whether
  the account exists.
- No new dependency: an in-memory limiter would not work on Vercel (many instances), and Upstash would add a service.

## ACs
| AC | Source | Test name | File |
| --- | --- | --- | --- |
| SEC1.1 | PRD | `AC SEC1.1: fewer than 5 failures in the window are allowed` / `… the 5th failure blocks until the oldest leaves the window` | `rate-limit.test.ts` |
| SEC1.1 | PRD | `AC SEC1.1: failures older than 15 minutes do not count` | same |
| SEC1.1 | PRD | `AC SEC1.1: after 5 wrong passwords even the right password is refused` | `sign-in.int.test.ts` |
| SEC1.2 | PRD | `AC SEC1.2: a successful sign-in clears earlier failures` | `sign-in.int.test.ts` |
| SEC1.3 | PRD | `AC SEC1.3: an unknown email is limited the same way and gets the same answer` | `sign-in.int.test.ts` |
| SEC1.3 | PRD | `AC SEC1.3: the refusal says when to try again` (minutes, rounded up) | `rate-limit.test.ts` |
| SEC1.4 (assumed) | — | `AC SEC1.4 (assumed): email is trimmed and lower-cased before counting` | `sign-in.int.test.ts` |
| SEC1.5 (assumed, review M1) | security-reviewer | `AC SEC1.5 (assumed): a burst of parallel guesses gets at most 5 password checks` | `sign-in.int.test.ts` |
| SEC1.6 (assumed, review M3) | security-reviewer | `AC SEC1.6 (assumed): failures older than the window are pruned, and over-long emails are not stored` | `sign-in.int.test.ts` |

Property: never blocked with < 5 recent failures; when blocked, `retryAfterMs` is in (0, 15 min].

## Design
```ts
// src/lib/domain/rate-limit.ts
export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;
export type SignInDecision = { allowed: true } | { allowed: false; retryAfterMs: number; reason: string };
export function signInDecision(failureTimes: readonly number[], now: number): SignInDecision;

// src/server/services/sign-in.ts
export type VerifyResult =
  | { ok: true; user: { id: string; name: string; email: string } }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "rate_limited"; message: string };
export function verifyCredentials(db, email, password, now: number): Promise<VerifyResult>;
```
`authorize()` calls `verifyCredentials(getDb(), …, Date.now())`; `rate_limited` → `throw new RateLimited(minutes)`
(`code = "rate_limited:<minutes>"`); `signInAction` turns that code into the domain's message ("Too many sign-in
attempts. Try again in N minutes."). The code carries only the wait time, never whether the account exists.

Review follow-up: the first version was check-then-insert, so a parallel burst could exceed 5 (security-reviewer M1).
Fixed with a transaction-scoped advisory lock per email (SEC1.5). Stale rows are pruned on every attempt (M3, SEC1.6).

UI slice: none beyond the error message on the existing sign-in form.
