import bcrypt from "bcryptjs";
import { z } from "zod";

import { signInDecision, WINDOW_MS } from "@/lib/domain/rate-limit";

import type { Db } from "../db";

export type VerifyResult =
  | { ok: true; user: { id: string; name: string; email: string } }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "rate_limited"; message: string; retryAfterMs: number };

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

// A precomputed hash so unknown emails take as long as wrong passwords (no user enumeration by timing, OWASP A07).
const DUMMY_HASH = "$2b$12$JYzbbPoWeVVoCE77oWU7oO.2HJGsLMuYHc3ANp8BaHkx.dPwTQhze";

/**
 * The credential check behind Auth.js `authorize()` (SEC1, OWASP A07): rate limit per email, then bcrypt.
 * `now` is passed in so tests control the clock.
 */
export async function verifyCredentials(db: Db, email: unknown, password: unknown, now: number): Promise<VerifyResult> {
  const parsed = credentialsSchema.safeParse({ email, password });
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const key = parsed.data.email;

  const since = new Date(now - WINDOW_MS);
  const failures = await db.signInFailure.findMany({ where: { email: key, at: { gt: since } }, select: { at: true } });
  const decision = signInDecision(
    failures.map((f) => f.at.getTime()),
    now,
  );
  // Checked before the password, and for unknown emails too, so the answer never depends on the account (SEC1.3).
  if (!decision.allowed) {
    return { ok: false, reason: "rate_limited", message: decision.reason, retryAfterMs: decision.retryAfterMs };
  }

  const user = await db.user.findUnique({ where: { email: key } });
  const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    await db.signInFailure.create({ data: { email: key, at: new Date(now) } });
    return { ok: false, reason: "invalid" };
  }
  await db.signInFailure.deleteMany({ where: { email: key } }); // SEC1.2
  return { ok: true, user: { id: user.id, name: user.name, email: user.email } };
}
