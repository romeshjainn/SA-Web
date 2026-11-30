import { describe, expect, it } from "vitest";
import { loginPathFor, sanitizeNext } from "@/lib/auth/redirect";

describe("sanitizeNext", () => {
  it.each([
    ["/", "/"],
    ["/documents", "/documents"],
    ["/settings/security?tab=1", "/settings/security?tab=1"],
    ["/reset-password", "/reset-password"],
    ["/documents#frag", "/documents"],
    ["/a/../passwords", "/passwords"],
  ])("keeps same-origin path %s", (input, expected) => {
    expect(sanitizeNext(input)).toBe(expected);
  });

  it.each([
    "https://evil.example/",
    "http://evil.example",
    "//evil.example",
    "//evil.example/path",
    "/\\evil.example",
    "\\\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "javascript:alert(1)",
    "data:text/html,hi",
    "evil.example",
    "",
    " /documents",
    "/login",
    "/login?next=/x",
    "/signup",
    "/forgot-password",
    "/auth/callback?code=x",
    "/AUTH/confirm",
    "/api/shares",
    "/" + "a".repeat(3000),
  ])("rejects %j", (input) => {
    expect(sanitizeNext(input, "/fallback")).toBe("/fallback");
  });

  it("rejects non-string input", () => {
    expect(sanitizeNext(undefined)).toBe("/");
    expect(sanitizeNext(null)).toBe("/");
    expect(sanitizeNext(["/a"])).toBe("/");
  });

  it("never returns a protocol-relative or absolute URL", () => {
    for (const input of ["/./evil.com", "/.//evil.com", "/%2F%2Fevil.com", "/%5Cevil.com", "/%0a/evil", "/%09/evil.com"]) {
      const out = sanitizeNext(input);
      expect(out.startsWith("/")).toBe(true);
      expect(out.startsWith("//")).toBe(false);
      expect(new URL(out, "https://vault.test").origin).toBe("https://vault.test");
    }
  });
});

describe("loginPathFor", () => {
  it("omits next for the root", () => {
    expect(loginPathFor("/")).toBe("/login");
  });

  it("encodes the next path", () => {
    expect(loginPathFor("/documents?q=a b")).toBe(`/login?next=${encodeURIComponent("/documents?q=a%20b")}`);
  });

  it("drops unsafe next values", () => {
    expect(loginPathFor("//evil.example")).toBe("/login");
  });
});
