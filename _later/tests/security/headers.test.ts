import {
  buildApiSecurityHeaders,
  buildContentSecurityPolicy,
  buildSecurityHeaders,
  generateNonce,
} from "@/core/security/headers";

const NONCE = "AAECAwQFBgcICQoLDA0ODw==";

function directives(csp: string): Map<string, string> {
  return new Map(
    csp.split(";").map((d) => {
      const [name = "", ...rest] = d.trim().split(/\s+/);
      return [name, rest.join(" ")] as const;
    }),
  );
}

describe("generateNonce", () => {
  it("returns 16 random bytes as base64, unique per call", () => {
    const a = generateNonce();
    const b = generateNonce();
    expect(Buffer.from(a, "base64")).toHaveLength(16);
    expect(a).toMatch(/^[A-Za-z0-9+/]+={0,2}$/);
    expect(a).not.toBe(b);
  });
});

describe("buildContentSecurityPolicy", () => {
  it("is strict in production", () => {
    const d = directives(buildContentSecurityPolicy({ nonce: NONCE, isDev: false }));
    expect(d.get("default-src")).toBe("'self'");
    expect(d.get("script-src")).toBe(`'self' 'nonce-${NONCE}' 'strict-dynamic' 'wasm-unsafe-eval'`);
    expect(d.get("style-src")).toBe(`'self' 'nonce-${NONCE}'`);
    expect(d.get("style-src-attr")).toBe("'unsafe-inline'");
    expect(d.get("img-src")).toBe("'self' blob: data:");
    expect(d.get("font-src")).toBe("'self'");
    expect(d.get("connect-src")).toBe("'self'");
    expect(d.get("worker-src")).toBe("'self' blob:");
    expect(d.get("manifest-src")).toBe("'self'");
    expect(d.get("media-src")).toBe("'self' blob:");
    expect(d.get("object-src")).toBe("'none'");
    expect(d.get("base-uri")).toBe("'none'");
    expect(d.get("form-action")).toBe("'self'");
    expect(d.get("frame-ancestors")).toBe("'none'");
    expect(d.has("upgrade-insecure-requests")).toBe(true);
  });

  it("never allows unsafe-inline scripts or unsafe-eval in production", () => {
    const csp = buildContentSecurityPolicy({ nonce: NONCE, isDev: false });
    expect(directives(csp).get("script-src")).not.toContain("unsafe-inline");
    expect(csp).not.toMatch(/'unsafe-eval'/); // 'wasm-unsafe-eval' (WASM only, ADR-0004) is allowed
  });

  it("adds unsafe-eval and drops upgrade-insecure-requests only in development", () => {
    const d = directives(buildContentSecurityPolicy({ nonce: NONCE, isDev: true }));
    expect(d.get("script-src")).toContain("'unsafe-eval'");
    expect(d.has("upgrade-insecure-requests")).toBe(false);
  });

  it("rejects nonces that could inject directives", () => {
    expect(() => buildContentSecurityPolicy({ nonce: "x'; script-src *", isDev: false })).toThrow();
    expect(() => buildContentSecurityPolicy({ nonce: "", isDev: false })).toThrow();
  });
});

describe("buildSecurityHeaders", () => {
  it("sets the hardening headers and HSTS in production", () => {
    const h = buildSecurityHeaders({ nonce: NONCE, isDev: false });
    expect(h["Referrer-Policy"]).toBe("no-referrer");
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["Cross-Origin-Opener-Policy"]).toBe("same-origin");
    expect(h["Cross-Origin-Resource-Policy"]).toBe("same-origin");
    expect(h["Permissions-Policy"]).toContain("camera=(self)");
    for (const feature of ["microphone", "geolocation", "payment", "usb", "browsing-topics"]) {
      expect(h["Permissions-Policy"]).toContain(`${feature}=()`);
    }
    // Deprecated FLoC feature: Chrome warns about unknown features in the console (CR-14).
    expect(h["Permissions-Policy"]).not.toContain("interest-cohort");
    expect(h["Strict-Transport-Security"]).toBe("max-age=63072000; includeSubDomains");
    expect(h["Content-Security-Policy"]).toContain(`'nonce-${NONCE}'`);
  });

  it("omits HSTS in development", () => {
    expect(buildSecurityHeaders({ nonce: NONCE, isDev: true })["Strict-Transport-Security"]).toBeUndefined();
  });
});

describe("buildApiSecurityHeaders", () => {
  it("adds no-store and a deny-all CSP", () => {
    const h = buildApiSecurityHeaders({ isDev: false });
    expect(h["Cache-Control"]).toBe("no-store");
    expect(h["X-Content-Type-Options"]).toBe("nosniff");
    expect(h["X-Frame-Options"]).toBe("DENY");
    expect(h["Strict-Transport-Security"]).toBe("max-age=63072000; includeSubDomains");
    expect(h["Content-Security-Policy"]).toBe("default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  });
});
