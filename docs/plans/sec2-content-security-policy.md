# Plan — SEC2 Content-Security-Policy (issue #11)

PRD SEC2: every response carries a CSP that allows scripts, styles, frames and form posts only from the app itself;
the app keeps working under it. Closes the "no CSP" gap in `docs/security.md` (OWASP A05; limits XSS reach, A03).

## Context
- `next.config.ts` already sends the A05 baseline headers (`X-Frame-Options`, `nosniff`, HSTS, …) for `/:path*`.
- Next.js guide (`node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md`): a **nonce** CSP forces
  dynamic rendering and is *incompatible with Partial Prerendering*, which every page here uses (◐). So we use the
  guide's "without nonces" policy: `'unsafe-inline'` for scripts/styles (Next's inline bootstrap), `'unsafe-eval'`
  only in development (React debugging). The experimental SRI mode is not used (experimental; noted as next step).
- `upgrade-insecure-requests` is left out deliberately: Vercel serves HTTPS only and HSTS is already sent. (The first
  draft claimed it would break the E2E run on `http://localhost`; security-reviewer finding 3 pointed out that this was
  not verified, so the claim is dropped.)

## ACs
| AC | Source | Test name | File |
| --- | --- | --- | --- |
| SEC2.1 | PRD | `AC SEC2.1: the policy allows only the app's own origin for everything else` | `src/lib/csp.test.ts` |
| SEC2.1 | PRD | `AC SEC2.1: plugins, base-uri hijack, foreign form targets and framing are refused` | same |
| SEC2.3 (assumed) | — | `AC SEC2.3 (assumed): 'unsafe-eval' only in development` | same |
| SEC2.1, SEC2.2 | PRD | E2E: `AC SEC2.1/SEC2.2: every page answers with the CSP header and runs without CSP violations` (+ all other journeys pass with the header on) | `e2e/household-journey.spec.ts` |
| SEC2.1 | PRD | `AC SEC2.1: inline event-handler attributes (onerror=…) are refused even though inline <script> is allowed` (also asserts `'unsafe-inline'` stays for Next.js's inline bootstrap, see Context) | `src/lib/csp.test.ts` |
| SEC2.2 | PRD | E2E: `AC SEC2.2: the CSP violation recorder catches a real violation` (the violation check above listens for `securitypolicyviolation` events; this proves it fires) | `e2e/household-journey.spec.ts` |

## Design
```ts
// src/lib/csp.ts — pure, imported by next.config.ts
export function contentSecurityPolicy(opts: { dev: boolean }): string;
```
Directives: `default-src 'self'`, `script-src 'self' 'unsafe-inline'[ 'unsafe-eval']`, `style-src 'self'
'unsafe-inline'`, `img-src 'self' blob: data:`, `font-src 'self'`, `connect-src 'self'`, `object-src 'none'`,
`base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, and `script-src-attr 'none'` (added after security review).
