# Security — OWASP Top 10 in Nestmates

Imported by `CLAUDE.md`. Every PR is checked against this file by the `security-reviewer` sub-agent and the Claude
PR review; the 8-gate pipeline is in the table at the end.

## Threat model in one paragraph
Users are roommates who trust each other with chores and money but must not see **other** households. The valuable
things are: household membership (who can read balances), the invite link (a bearer secret), passwords, and the
integrity of money records. There are no real payments, so the worst realistic attack is reading or changing another
household's data (IDOR) or taking over an account.

## OWASP Top 10 (2021) → what we do, and where

| OWASP | Risk here | Control | Code / test |
| --- | --- | --- | --- |
| **A01 Broken access control** | Reading/changing another household by guessing ids; roommate doing admin actions | Every server action calls `requireUser()`; every service goes through `loadAs(db, user, household, role)` → domain `requireRole`. Child rows are fetched with `householdId` in the `where`. Unknown and foreign households both return `NOT_MEMBER` → 404 (no probing). Roles are per household. | `src/lib/domain/household.ts`, `src/server/services/households.ts`; tests `AC US1.6`, `households.int.test.ts` ("hides other households"), E2E "a stranger cannot open someone else's household" |
| **A02 Cryptographic failures** | Weak password storage; guessable invites | bcrypt cost 12; invite tokens = 192 bits from `crypto.randomBytes`, rotatable; JWT sessions signed with `AUTH_SECRET` (env only); HSTS header | `src/auth.ts`, `households.ts#newInviteToken`, `next.config.ts` |
| **A03 Injection** | SQL injection, XSS | Prisma parameterised queries only (one `$executeRawUnsafe` with a constant string, in the test helper); React escaping, no `dangerouslySetInnerHTML`; Zod on every `FormData` field and on the `Expense.split` JSON column | `src/server/actions.ts`, `src/lib/validation.ts`; CodeQL `security-extended` |
| **A04 Insecure design** | Rules enforced only in UI | All rules in the pure domain, re-checked on the server for every write; UI hiding a button is never the control | `src/lib/domain/*` |
| **A05 Security misconfiguration** | Clickjacking, MIME sniffing, verbose errors | `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS, no `X-Powered-By`; **Content-Security-Policy** (no foreign origins, `script-src-attr 'none'`, `object-src 'none'`, `frame-ancestors 'none'`, `form-action 'self'`; inline script/style still allowed, see gaps); users only see `DomainError` messages | `next.config.ts`, `src/lib/csp.ts`, `actions.ts#run`; tests `AC SEC2.*`, E2E "every page answers with the CSP header" |
| **A06 Vulnerable components** | Known CVEs in deps | `npm audit --audit-level=high` gate in CI; `overrides` pin patched transitive versions; Dependabot-style review before upgrades (CLAUDE.md) | `.github/workflows/ci.yml`, `package.json#overrides` |
| **A07 Identification & auth failures** | Account enumeration, brute force, open redirect after login | Same message for unknown email and wrong password, constant-time compare against a dummy hash; passwords ≥ 10 chars; `safeNext()` only allows same-site relative paths; session re-reads the user so deleted accounts are signed out; **5 failed sign-ins per email per 15 min** (unknown emails too, same answer) | `src/auth.ts`, `services/sign-in.ts`, `domain/rate-limit.ts`, `actions.ts#safeNext`, `session.ts`; tests `AC SEC1.*` |
| **A08 Software & data integrity** | Tampered JSON, unreviewed code | JSON column parsed with Zod on read; branch protection + PR review (human + AI); lockfile committed, `npm ci` in CI | `money.ts#readExpenses`, PR template |
| **A09 Logging & monitoring failures** | Secrets in logs | No logging of credentials/tokens; Vercel request logs; gitleaks blocks secrets in commits | `.githooks/pre-commit`, CI `security` job |
| **A10 SSRF** | Server fetching user URLs | The server never fetches user-supplied URLs | — |

Known gaps (tracked for the next sprint): no email verification.

The sign-in limit is per email (SEC1): it stops password guessing against one account, but anyone who knows an
email can keep that account locked by failing 5 times every 15 minutes, and it does not slow a spray across many
emails. A per-IP limit (Vercel WAF) would address both; attempts for one email are serialised with a Postgres
advisory lock, so parallel bursts are counted correctly.

The CSP (SEC2) has no nonces, because nonces force dynamic rendering and are incompatible with Partial Prerendering,
so `script-src` and `style-src` keep `'unsafe-inline'` for Next.js's inline bootstrap and styles: the CSP blocks foreign
script origins, injected event-handler attributes, plugins, framing and foreign form targets, but not an injected
inline `<script>` — React escaping (A03) remains the XSS control. Next step: the experimental SRI mode, or nonces if
PPR is dropped.

## Security gates (from the 8-gate pipeline)

| # | Gate | Where | Blocks |
| --- | --- | --- | --- |
| 1 | Pre-commit secrets detection (gitleaks, staged changes, fail-closed) | `.githooks/pre-commit` (enabled by `npm install`) | the commit |
| 2 | Secrets scan of full history (gitleaks) | CI `security` job | the PR |
| 3 | Dependency scanning (`npm audit --audit-level=high`) | CI `security` job | the PR |
| 4 | SAST (CodeQL, `security-extended`) | `.github/workflows/codeql.yml` | the PR (code-scanning alerts) |
| 5 | Security-focused sub-agent (`security-reviewer`) + Claude PR review "Risk" section | `.claude/agents/security-reviewer.md`, `claude-review.yml` | review verdict |
| 6 | Agent guardrails: hooks block edits to `.env*`, migrations, generated code; `deny` rules for `.env` reads, `curl`, force-push, `--no-verify` | `.claude/settings.json`, `.claude/hooks/protect-files.mjs` | the tool call |
| 7 | Security acceptance criteria in every story + Definition of Done | `docs/definition-of-done.md`, issue form | merge |
| 8 | Authorization tests (unit + integration + E2E) | see A01 row | CI |
