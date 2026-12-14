/**
 * PRD SEC2 (OWASP A05; limits the reach of an XSS bug, A03). Without nonces, because a nonce CSP forces dynamic
 * rendering and is incompatible with Partial Prerendering (Next.js CSP guide). Imported by `next.config.ts`.
 */
export function contentSecurityPolicy({ dev }: { dev: boolean }): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Next.js inlines its bootstrap script; React needs eval only for dev-time error stacks.
    "script-src": ["'self'", "'unsafe-inline'", ...(dev ? ["'unsafe-eval'"] : [])],
    // React never renders inline handlers, so injected onerror=/onclick= attributes can be refused outright.
    "script-src-attr": ["'none'"],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}
