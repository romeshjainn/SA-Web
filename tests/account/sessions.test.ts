import { describe, expect, it } from "vitest";
import type { MySession } from "@/lib/supabase/database.types";
import { describeSecurityEvent, eventMeta, maskIp, toSessionViews, type SecurityEventRow } from "@/lib/auth/sessions";
import { deviceKind } from "@/lib/sharing/device";

const CHROME_WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const SAFARI_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const IPAD = "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1";

function session(overrides: Partial<MySession>): MySession {
  return {
    id: "s",
    created_at: "2026-11-01T00:00:00Z",
    last_active_at: "2026-11-02T00:00:00Z",
    user_agent: null,
    ip: null,
    not_after: null,
    is_current: false,
    ...overrides,
  };
}

function event(overrides: Partial<SecurityEventRow>): SecurityEventRow {
  return { id: 1, kind: "signed_in", at: "2026-11-01T00:00:00Z", device: null, approx_location: null, session_id: null, ...overrides };
}

describe("maskIp", () => {
  it("keeps already-masked server values", () => {
    expect(maskIp("203.0.113.x")).toBe("203.0.113.x");
    expect(maskIp("2001:db8:abcd::/48")).toBe("2001:db8:abcd::/48");
  });

  it("masks full addresses defensively", () => {
    expect(maskIp("203.0.113.42")).toBe("203.0.113.x");
    expect(maskIp("::ffff:198.51.100.7")).toBe("198.51.100.x");
    expect(maskIp("2001:0db8:abcd:0012:0000:0000:0000:0001")).toBe("2001:db8:abcd::/48");
    expect(maskIp("2001:db8::1")).toBe("2001:db8:0::/48");
  });

  it("returns null for missing or unrecognised values", () => {
    expect(maskIp(null)).toBeNull();
    expect(maskIp("")).toBeNull();
    expect(maskIp("localhost")).toBeNull();
  });
});

describe("toSessionViews", () => {
  it("parses the user agent, keeps the current session first and sorts others by activity", () => {
    const views = toSessionViews([
      session({ id: "old", user_agent: SAFARI_IOS, last_active_at: "2026-11-03T00:00:00Z", ip: "198.51.100.x" }),
      session({ id: "new", user_agent: IPAD, last_active_at: "2026-11-20T00:00:00Z" }),
      session({ id: "me", user_agent: CHROME_WIN, is_current: true, last_active_at: "2026-11-01T00:00:00Z" }),
      session({ id: "me" }),
    ]);
    expect(views.map((view) => view.id)).toEqual(["me", "new", "old"]);
    expect(views[0]).toMatchObject({ current: true, device: "Chrome on Windows", kind: "desktop" });
    expect(views[1]).toMatchObject({ device: "Safari on iPadOS", kind: "tablet", ip: null });
    expect(views[2]).toMatchObject({ device: "Safari on iOS", kind: "phone", ip: "198.51.100.x" });
  });

  it("uses only recorded sign-in locations for the same session", () => {
    const views = toSessionViews(
      [session({ id: "a" }), session({ id: "b" })],
      [
        event({ id: 1, session_id: "a", approx_location: "Pune, MH, IN", at: "2026-11-01T00:00:00Z" }),
        event({ id: 2, session_id: "a", approx_location: "Mumbai, MH, IN", at: "2026-11-05T00:00:00Z" }),
        event({ id: 3, kind: "signed_out", session_id: "b", approx_location: "Delhi, DL, IN" }),
      ],
    );
    expect(views.find((view) => view.id === "a")?.location).toBe("Mumbai, MH, IN");
    expect(views.find((view) => view.id === "b")?.location).toBeNull();
  });

  it("falls back to sign-in time when last activity is missing", () => {
    const [view] = toSessionViews([session({ id: "x", last_active_at: null, user_agent: "" })]);
    expect(view.lastActiveAt).toBe("2026-11-01T00:00:00Z");
    expect(view.device).toBe("Unknown device");
    expect(view.kind).toBe("unknown");
  });
});

describe("security events", () => {
  it("labels every known kind and tolerates unknown ones", () => {
    expect(describeSecurityEvent("all_sessions_revoked")).toEqual({ label: "Signed out everywhere", tone: "warning" });
    expect(describeSecurityEvent("signed_in").tone).toBe("default");
    expect(describeSecurityEvent("something_new").label).toBe("Security activity");
  });

  it("joins device and location", () => {
    expect(eventMeta({ device: "Chrome on Windows", approx_location: "Pune, MH, IN" })).toBe("Chrome on Windows · Pune, MH, IN");
    expect(eventMeta({ device: null, approx_location: " " })).toBe("");
  });
});

describe("deviceKind", () => {
  it("maps coarse labels to icon kinds", () => {
    expect(deviceKind("Chrome on Android")).toBe("phone");
    expect(deviceKind("Firefox on Linux")).toBe("desktop");
    expect(deviceKind("Automated client")).toBe("unknown");
    expect(deviceKind(null)).toBe("unknown");
  });
});
