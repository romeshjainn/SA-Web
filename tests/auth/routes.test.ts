import { describe, expect, it } from "vitest";
import { classifyPath, decideProxy, isClientTransition, needsSession } from "@/lib/auth/routes";

describe("isClientTransition", () => {
  const transition = { "sec-fetch-dest": "empty", "sec-fetch-site": "same-origin" };

  it("accepts only same-origin GET fetches of app pages", () => {
    expect(isClientTransition("GET", "/notes", new Headers(transition))).toBe(true);
    expect(isClientTransition("POST", "/notes", new Headers(transition))).toBe(false);
    expect(isClientTransition("GET", "/api/shares", new Headers(transition))).toBe(false);
    expect(isClientTransition("GET", "/login", new Headers(transition))).toBe(false);
    expect(isClientTransition("GET", "/notes", new Headers({ ...transition, "sec-fetch-dest": "document" }))).toBe(false);
    expect(isClientTransition("GET", "/notes", new Headers({ ...transition, "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isClientTransition("GET", "/notes", new Headers({ ...transition, "next-action": "x" }))).toBe(false);
    expect(isClientTransition("GET", "/notes", new Headers())).toBe(false);
  });
});

describe("classifyPath", () => {
  it.each([
    ["/s/abc123", "bypass"],
    ["/api/health", "bypass"],
    ["/api/shares/access", "bypass"],
    ["/ota/manifest.json", "bypass"],
    ["/ota/other", "protected"],
    ["/api/cron/cleanup", "bypass"],
    ["/sw.js", "bypass"],
    ["/manifest.webmanifest", "bypass"],
    ["/login", "guest"],
    ["/signup", "protected"],
    ["/forgot-password", "protected"],
    ["/reset-password", "protected"],
    ["/auth/callback", "protected"],
    ["/auth/confirm", "protected"],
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
    expect(decideProxy({ pathname: "/login", search: "", isAuthenticated: false })).toEqual({ type: "next" });
  });

  it("keeps public routes reachable", () => {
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
