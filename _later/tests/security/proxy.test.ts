import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config, proxy } from "@/proxy";

const API_CSP = "default-src 'none'; frame-ancestors 'none'; base-uri 'none'";

function run(path: string) {
  return proxy(new NextRequest(new URL(path, "https://vault.example.test")));
}

describe("proxy matcher (SEC-05)", () => {
  it("has the expected shape", () => {
    expect(config).toEqual({ matcher: ["/((?!_next/static/|_next/image$|favicon\\.ico$).*)"] });
  });

  it.each(["/_next/static/chunks/app.js", "/_next/static/css/x.css", "/_next/image", "/_next/image?url=%2Fa.png&w=64&q=75", "/favicon.ico"])(
    "skips exactly the excluded asset path %s",
    (url) => {
      expect(unstable_doesMiddlewareMatch({ config, url })).toBe(false);
    },
  );

  it.each([
    "/",
    "/credentials",
    "/_next/staticX",
    "/_next/static",
    "/_next/image-evil",
    "/_next/imageX/a",
    "/favicon.icoX",
    "/favicon.ico/evil",
    "/favicon.ico.html",
    "/faviconXico",
    "/x/favicon.ico",
    "/api/health",
    "/api/nope",
  ])("runs on %s (lookalikes included)", (url) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(true);
  });
});

describe("proxy headers", () => {
  const prevEnv = process.env.NODE_ENV;
  beforeAll(() => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
  });
  afterAll(() => {
    (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
  });

  it.each(["/", "/_next/staticX", "/favicon.icoX", "/_next/image-evil"])("HTML path %s gets a nonce CSP and all headers", (path) => {
    const res = run(path);
    const csp = res.headers.get("content-security-policy") ?? "";
    expect(csp).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("strict-transport-security")).toBe("max-age=63072000; includeSubDomains");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(res.headers.get("permissions-policy")).not.toContain("interest-cohort");
    // The nonce is forwarded to Next.js on the request so it can stamp its own scripts.
    expect(res.headers.get("x-middleware-request-content-security-policy")).toBe(csp);
  });

  it("uses a fresh nonce per request", () => {
    const a = run("/").headers.get("content-security-policy");
    const b = run("/").headers.get("content-security-policy");
    expect(a).not.toBe(b);
  });

  it.each(["/api", "/api/health", "/api/nope", "/api/does/not/exist"])(
    "API path %s gets the deny-all CSP, no-store and the base headers",
    (path) => {
      const res = run(path);
      expect(res.headers.get("content-security-policy")).toBe(API_CSP);
      expect(res.headers.get("cache-control")).toBe("no-store");
      expect(res.headers.get("x-frame-options")).toBe("DENY");
      expect(res.headers.get("x-content-type-options")).toBe("nosniff");
      expect(res.headers.get("strict-transport-security")).toBe("max-age=63072000; includeSubDomains");
      expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    },
  );

  it("does not treat /apix as an API path", () => {
    expect(run("/apix").headers.get("content-security-policy")).toContain("'nonce-");
  });
});
