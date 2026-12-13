import { describe, expect, it } from "vitest";

import { contentSecurityPolicy } from "./csp";

function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...values]) => [name!, values]),
  );
}

describe("contentSecurityPolicy (SEC2)", () => {
  const prod = () => directives(contentSecurityPolicy({ dev: false }));

  it("AC SEC2.1: the policy allows only the app's own origin for everything else", () => {
    expect(prod().get("default-src")).toEqual(["'self'"]);
    for (const name of ["script-src", "style-src", "img-src", "font-src", "connect-src"]) {
      expect(prod().get(name)?.[0], name).toBe("'self'");
      // no other origin, scheme wildcard or "*"
      expect(
        prod()
          .get(name)!
          .filter((v) => /^(https?:|\*|[a-z0-9.-]+\.[a-z]{2,})/i.test(v)),
        name,
      ).toEqual([]);
    }
  });

  it("AC SEC2.1: plugins, base-uri hijack, foreign form targets and framing are refused", () => {
    expect(prod().get("object-src")).toEqual(["'none'"]);
    expect(prod().get("base-uri")).toEqual(["'self'"]);
    expect(prod().get("form-action")).toEqual(["'self'"]);
    expect(prod().get("frame-ancestors")).toEqual(["'none'"]);
  });

  it("AC SEC2.1: inline event-handler attributes (onerror=…) are refused even though inline <script> is allowed", () => {
    // security-reviewer finding 1: 'unsafe-inline' would otherwise also allow injected onerror/onclick attributes.
    expect(prod().get("script-src-attr")).toEqual(["'none'"]);
    // Deliberate: Next.js inlines its bootstrap script and styles; nonces are incompatible with PPR (see the plan).
    expect(prod().get("script-src")).toContain("'unsafe-inline'");
    expect(prod().get("style-src")).toContain("'unsafe-inline'");
  });

  it("AC SEC2.3 (assumed): 'unsafe-eval' only in development", () => {
    expect(prod().get("script-src")).not.toContain("'unsafe-eval'");
    expect(directives(contentSecurityPolicy({ dev: true })).get("script-src")).toContain("'unsafe-eval'");
  });
});
