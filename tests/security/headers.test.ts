import { describe, expect, it } from "vitest";
import { HSTS, securityHeaderRules, type HeaderRule } from "@/lib/security/headers";
import nextConfig from "@/next.config";

function sourceToRegExp(source: string) {
  const pattern = source.replace(/\/:path\*/g, "(?:/.*)?");
  return new RegExp(`^${pattern}$`);
}

function resolve(rules: HeaderRule[], path: string) {
  const out = new Map<string, string>();
  for (const rule of rules) {
    if (!sourceToRegExp(rule.source).test(path)) continue;
    for (const header of rule.headers) out.set(header.key.toLowerCase(), header.value);
  }
  return out;
}

const rules = securityHeaderRules({ supabaseUrl: "https://abc.supabase.co" });

describe("securityHeaderRules", () => {
  it("applies baseline headers to every route", () => {
    const h = resolve(rules, "/passwords");
    expect(h.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(h.get("strict-transport-security")).toBe(HSTS);
    expect(h.get("x-content-type-options")).toBe("nosniff");
    expect(h.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
    expect(h.get("cross-origin-opener-policy")).toBe("same-origin");
    expect(h.get("permissions-policy")).toContain("camera=(self)");
    expect(h.get("permissions-policy")).toContain("geolocation=()");
    expect(h.get("x-frame-options")).toBe("DENY");
    expect(h.has("cache-control")).toBe(false);
  });

  it("uses no-referrer and no-store for share pages", () => {
    const h = resolve(rules, "/s/abc123");
    expect(h.get("referrer-policy")).toBe("no-referrer");
    expect(h.get("cache-control")).toContain("no-store");
    expect(h.get("content-security-policy")).toBeDefined();
  });

  it("uses no-store for API routes", () => {
    const h = resolve(rules, "/api/shares/access");
    expect(h.get("cache-control")).toContain("no-store");
    expect(h.get("referrer-policy")).toBe("strict-origin-when-cross-origin");
  });

  it("omits HSTS in development", () => {
    const dev = resolve(securityHeaderRules({ isDev: true }), "/");
    expect(dev.has("strict-transport-security")).toBe(false);
  });

  it("is wired into next.config", async () => {
    expect(nextConfig.cacheComponents).toBe(true);
    expect(nextConfig.poweredByHeader).toBe(false);
    const configured = await nextConfig.headers!();
    const h = resolve(configured as HeaderRule[], "/s/token");
    expect(h.get("referrer-policy")).toBe("no-referrer");
    expect(h.get("content-security-policy")).toContain("default-src 'self'");
  });
});
