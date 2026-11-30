import { describe, expect, it } from "vitest";
import { classifyPath, decideProxy, needsSession } from "@/lib/auth/routes";

describe("classifyPath", () => {
  it.each([
    ["/auth/callback", "bypass"],
    ["/auth/confirm", "bypass"],
    ["/s/abc123", "bypass"],
    ["/api/health", "bypass"],
    ["/api/shares/access", "bypass"],
    ["/api/cron/cleanup", "bypass"],
    ["/sw.js", "bypass"],
    ["/manifest.webmanifest", "bypass"],
    ["/login", "guest"],
    ["/signup", "guest"],
    ["/forgot-password", "guest"],
    ["/reset-password", "open"],
    ["/api/shares", "protected-api"],
    ["/api/healthz", "protected-api"],
    ["/api/shares/access-log", "protected-api"],
    ["/", "protected"],
    ["/settings", "protected"],
    ["/shared", "protected"],
    ["/sx", "protected"],
    ["/loginx", "protected"],
    ["/authority", "protected"],
  ] as const)("%s -> %s", (pathname, expected) => {
    expect(classifyPath(pathname)).toBe(expected);
  });

  it("only skips session work for bypass routes", () => {
    expect(needsSession("/s/token")).toBe(false);
    expect(needsSession("/login")).toBe(true);
    expect(needsSession("/documents")).toBe(true);
  });
});

describe("decideProxy", () => {
  it("redirects anonymous users from app routes with a safe next", () => {
    expect(decideProxy({ pathname: "/documents", search: "?q=pan", isAuthenticated: false })).toEqual({
      type: "redirect",
      location: `/login?next=${encodeURIComponent("/documents?q=pan")}`,
    });
    expect(decideProxy({ pathname: "/", search: "", isAuthenticated: false })).toEqual({ type: "redirect", location: "/login" });
  });

  it("lets authenticated users through to app routes", () => {
    expect(decideProxy({ pathname: "/documents", search: "", isAuthenticated: true })).toEqual({ type: "next" });
  });

  it("returns 401 for anonymous protected API calls", () => {
    expect(decideProxy({ pathname: "/api/shares", search: "", isAuthenticated: false })).toEqual({ type: "unauthorized" });
    expect(decideProxy({ pathname: "/api/shares", search: "", isAuthenticated: true })).toEqual({ type: "next" });
  });

  it("sends signed-in users away from guest pages to a sanitized next", () => {
    expect(decideProxy({ pathname: "/login", search: "?next=%2Fpasswords", isAuthenticated: true })).toEqual({
      type: "redirect",
      location: "/passwords",
    });
    expect(decideProxy({ pathname: "/login", search: "?next=%2F%2Fevil.example", isAuthenticated: true })).toEqual({
      type: "redirect",
      location: "/",
    });
    expect(decideProxy({ pathname: "/signup", search: "", isAuthenticated: false })).toEqual({ type: "next" });
  });

  it("keeps reset-password and public routes reachable", () => {
    expect(decideProxy({ pathname: "/reset-password", search: "", isAuthenticated: true })).toEqual({ type: "next" });
    expect(decideProxy({ pathname: "/reset-password", search: "", isAuthenticated: false })).toEqual({ type: "next" });
    expect(decideProxy({ pathname: "/s/token", search: "", isAuthenticated: false })).toEqual({ type: "next" });
  });

  it("routes revoked sessions to the session-ended notice and keeps a safe next", () => {
    expect(decideProxy({ pathname: "/passwords", search: "?id=a", isAuthenticated: false, sessionEnded: true })).toEqual({
      type: "redirect",
      location: `/login?session=ended&next=${encodeURIComponent("/passwords?id=a")}`,
    });
    expect(decideProxy({ pathname: "/", search: "", isAuthenticated: false, sessionEnded: true })).toEqual({
      type: "redirect",
      location: "/login?session=ended",
    });
    expect(decideProxy({ pathname: "/api/shares", search: "", isAuthenticated: false, sessionEnded: true })).toEqual({ type: "unauthorized" });
    expect(decideProxy({ pathname: "/login", search: "", isAuthenticated: false, sessionEnded: true })).toEqual({ type: "next" });
  });
});
