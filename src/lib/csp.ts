/**
 * PRD SEC2 (OWASP A05; limits the reach of an XSS bug, A03). Without nonces, because a nonce CSP forces dynamic
 * rendering and is incompatible with Partial Prerendering (Next.js CSP guide). Imported by `next.config.ts`.
 */
export function contentSecurityPolicy(_opts: { dev: boolean }): string {
  throw new Error("not implemented");
}
