import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { hashSharePassword, verifySharePassword, SHARE_SCRYPT_PARAMS } = await import("@/lib/sharing/server/password");
const { bearerMatches, clientIpFrom, hashClientIp, rateLimitSubject, timingSafeEqualString } = await import(
  "@/lib/sharing/server/secrets"
);

describe("share password hashing (scrypt)", () => {
  it("hashes with a versioned format, unique salt and verifies", async () => {
    const a = await hashSharePassword("correct horse battery");
    const b = await hashSharePassword("correct horse battery");
    expect(a).toMatch(/^scrypt\$15\$8\$1\$[A-Za-z0-9_-]{22}\$[A-Za-z0-9_-]{43}$/);
    expect(a).not.toBe(b);
    expect(a.length).toBeGreaterThanOrEqual(16);
    expect(a.length).toBeLessThanOrEqual(512);
    expect(Math.log2(SHARE_SCRYPT_PARAMS.N)).toBe(15);
    expect(await verifySharePassword("correct horse battery", a)).toBe(true);
    expect(await verifySharePassword("correct horse batterY", a)).toBe(false);
    expect(await verifySharePassword("", a)).toBe(false);
  });

  it("normalises unicode before hashing", async () => {
    const hash = await hashSharePassword("ｐａｓｓｗｏｒｄ１２");
    expect(await verifySharePassword("password12", hash)).toBe(true);
  });

  it("never verifies malformed, tampered or out-of-policy hashes", async () => {
    const hash = await hashSharePassword("secret-password");
    const parts = hash.split("$");
    const tamperedKey = [...parts.slice(0, 5), parts[5].slice(0, -2) + (parts[5].endsWith("AA") ? "BA" : "AA")].join("$");
    expect(await verifySharePassword("secret-password", tamperedKey)).toBe(false);
    expect(await verifySharePassword("secret-password", "")).toBe(false);
    expect(await verifySharePassword("secret-password", "bcrypt$x")).toBe(false);
    expect(await verifySharePassword("secret-password", ["scrypt", "20", ...parts.slice(2)].join("$"))).toBe(false);
    expect(await verifySharePassword("secret-password", ["scrypt", "10", ...parts.slice(2)].join("$"))).toBe(false);
    expect(await verifySharePassword("secret-password", [...parts.slice(0, 4), "c2FsdA", parts[5]].join("$"))).toBe(false);
  });
});

describe("timing-safe comparisons", () => {
  it("compares strings of any length", () => {
    expect(timingSafeEqualString("abc", "abc")).toBe(true);
    expect(timingSafeEqualString("abc", "abd")).toBe(false);
    expect(timingSafeEqualString("abc", "abcd")).toBe(false);
    expect(timingSafeEqualString("", "")).toBe(true);
  });

  it("accepts only an exact Bearer secret", () => {
    const secret = "s".repeat(40);
    expect(bearerMatches(`Bearer ${secret}`, secret)).toBe(true);
    expect(bearerMatches(`bearer ${secret}`, secret)).toBe(false);
    expect(bearerMatches(`Bearer ${secret}x`, secret)).toBe(false);
    expect(bearerMatches(secret, secret)).toBe(false);
    expect(bearerMatches(null, secret)).toBe(false);
    expect(bearerMatches("Bearer ", "")).toBe(false);
    expect(bearerMatches(`Bearer ${secret} extra`, secret)).toBe(false);
  });
});

describe("client IP handling", () => {
  it("takes the first forwarded address and normalises it", () => {
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe("203.0.113.9");
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "203.0.113.9:4431" }))).toBe("203.0.113.9");
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "::ffff:198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "[2001:DB8::1]:443" }))).toBe("2001:db8::1");
    expect(clientIpFrom(new Headers({ "x-real-ip": "198.51.100.7" }))).toBe("198.51.100.7");
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "<script>" }))).toBe("unknown");
    expect(clientIpFrom(new Headers())).toBe("unknown");
  });

  it("groups IPv6 addresses by /64 for rate limiting", () => {
    expect(rateLimitSubject("2001:db8:1:2:aaaa::1")).toBe("2001:db8:1:2::/64");
    expect(rateLimitSubject("2001:db8:1:2:bbbb:cccc:dddd:eeee")).toBe("2001:db8:1:2::/64");
    expect(rateLimitSubject("::1")).toBe("0:0:0:0::/64");
    expect(rateLimitSubject("203.0.113.9")).toBe("203.0.113.9");
  });

  it("produces salted, non-reversible IP keys", () => {
    const salt = "x".repeat(32);
    const key = hashClientIp(salt, "203.0.113.9");
    expect(key).toMatch(/^[0-9a-f]{64}$/);
    expect(key).not.toContain("203");
    expect(hashClientIp("y".repeat(32), "203.0.113.9")).not.toBe(key);
    expect(hashClientIp(salt, "2001:db8:1:2::5")).toBe(hashClientIp(salt, "2001:db8:1:2::9"));
  });
});
