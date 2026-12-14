import bcrypt from "bcryptjs";
import { z } from "zod";

import { signInDecision, WINDOW_MS } from "@/lib/domain/rate-limit";

import type { Db } from "../db";

export type VerifyResult =
  | { ok: true; user: { id: string; name: string; email: string } }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "rate_limited"; message: string; retryAfterMs: number };

const credentialsSchema = z.object({
  email: z.string().trim().toLowerCase().max(254).email(), // 254: the longest valid address (RFC 5321)
  password: z.string().min(1).max(200),
});

// A precomputed hash so unknown emails take as long as wrong passwords (no user enumeration by timing, OWASP A07).
const DUMMY_HASH = "$2b$12$JYzbbPoWeVVoCE77oWU7oO.2HJGsLMuYHc3ANp8BaHkx.dPwTQhze";

/**
 * The credential check behind Auth.js `authorize()` (SEC1, OWASP A07): rate limit per email, then bcrypt.
 * `now` is passed in so tests control the clock.
 */
export async function verifyCredentials(db: Db, email: unknown, password: unknown, now: number): Promise<VerifyResult> {
  const since = new Date(now - WINDOW_MS);
  // SEC1.6: rows older than the window can never count again; dropping them on every attempt keeps the table small.
  await db.signInFailure.deleteMany({ where: { at: { lte: since } } });

  const parsed = credentialsSchema.safeParse({ email, password });
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const key = parsed.data.email;

  // SEC1.5: attempts for one email run one at a time (a transaction-scoped advisory lock), so a burst of parallel
  // guesses cannot all read "0 failures" before any of them is recorded.
  return db.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${key}))::text AS locked`;
      const failures = await tx.signInFailure.findMany({
        where: { email: key, at: { gt: since } },
        select: { at: true },
      });
      const decision = signInDecision(
        failures.map((f) => f.at.getTime()),
        now,
      );
      // Checked before the password, and for unknown emails too, so the answer never depends on the account (SEC1.3).
      if (!decision.allowed) {
        return {
          ok: false,
          reason: "rate_limited",
          message: decision.reason,
          retryAfterMs: decision.retryAfterMs,
        } as const;
      }

      const user = await tx.user.findUnique({ where: { email: key } });
      const ok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
      if (!user || !ok) {
        await tx.signInFailure.create({ data: { email: key, at: new Date(now) } });
        return { ok: false, reason: "invalid" } as const;
      }
      await tx.signInFailure.deleteMany({ where: { email: key } }); // SEC1.2
      return { ok: true, user: { id: user.id, name: user.name, email: user.email } } as const;
    },
    { timeout: 30_000, maxWait: 30_000 },
  );
}
