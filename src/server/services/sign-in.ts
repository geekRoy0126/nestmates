import type { Db } from "../db";

export type VerifyResult =
  | { ok: true; user: { id: string; name: string; email: string } }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "rate_limited"; message: string; retryAfterMs: number };

/**
 * The credential check behind Auth.js `authorize()` (SEC1, OWASP A07): rate limit per email, then bcrypt.
 * `now` is passed in so tests control the clock.
 */
export async function verifyCredentials(
  _db: Db,
  _email: string,
  _password: string,
  _now: number,
): Promise<VerifyResult> {
  throw new Error("not implemented");
}
