import { describe, expect, it } from "vitest";
import { decideShareAccess, type ShareAccessRecord } from "@/lib/sharing/decision";
import { coarseDevice } from "@/lib/sharing/device";
import { checkShareExpiry, createShareRequestSchema, shareAccessRequestSchema } from "@/lib/sharing/schemas";
import { TOKEN } from "./fixtures";

const NOW = new Date("2026-11-28T12:00:00.000Z");
const HOUR = 3_600_000;

const validRequest = {
  id: "8f14e45f-ceea-4e7a-9a3b-1b2c3d4e5f60",
  token: TOKEN,
  expiresAt: new Date(NOW.getTime() + 24 * HOUR).toISOString(),
  allowDownload: false,
  maxViews: null,
  password: null,
};

describe("createShareRequestSchema", () => {
  it("accepts a valid request", () => {
    expect(createShareRequestSchema.safeParse(validRequest).success).toBe(true);
    expect(createShareRequestSchema.safeParse({ ...validRequest, maxViews: 5, password: "long enough" }).success).toBe(true);
  });

  it.each([
    ["unknown keys", { ...validRequest, userId: "x" }],
    ["bad id", { ...validRequest, id: "not-a-uuid" }],
    ["short token", { ...validRequest, token: "abc" }],
    ["token with bad chars", { ...validRequest, token: `${TOKEN.slice(0, 42)}+` }],
    ["non-ISO expiry", { ...validRequest, expiresAt: "tomorrow" }],
    ["zero views", { ...validRequest, maxViews: 0 }],
    ["too many views", { ...validRequest, maxViews: 1001 }],
    ["fractional views", { ...validRequest, maxViews: 1.5 }],
    ["short password", { ...validRequest, password: "short" }],
    ["blank password", { ...validRequest, password: "         " }],
    ["long password", { ...validRequest, password: "x".repeat(129) }],
    ["missing allowDownload", { ...validRequest, allowDownload: undefined }],
  ])("rejects %s", (_, value) => {
    expect(createShareRequestSchema.safeParse(value).success).toBe(false);
  });
});

describe("checkShareExpiry", () => {
  const at = (ms: number) => new Date(NOW.getTime() + ms).toISOString();

  it("allows 1 hour (with small clock skew) up to 90 days", () => {
    expect(checkShareExpiry(at(HOUR), NOW).ok).toBe(true);
    expect(checkShareExpiry(at(HOUR - 2 * 60_000), NOW).ok).toBe(true);
    expect(checkShareExpiry(at(90 * 24 * HOUR), NOW).ok).toBe(true);
  });

  it("rejects too soon, too late and invalid values", () => {
    expect(checkShareExpiry(at(30 * 60_000), NOW)).toEqual({ ok: false, reason: "too_soon" });
    expect(checkShareExpiry(at(-HOUR), NOW)).toEqual({ ok: false, reason: "too_soon" });
    expect(checkShareExpiry(at(90 * 24 * HOUR + 1000), NOW)).toEqual({ ok: false, reason: "too_late" });
    expect(checkShareExpiry("garbage", NOW)).toEqual({ ok: false, reason: "invalid" });
  });
});

describe("shareAccessRequestSchema", () => {
  it("defaults the intent to view and rejects extra keys", () => {
    expect(shareAccessRequestSchema.parse({ token: TOKEN })).toEqual({ token: TOKEN, intent: "view" });
    expect(shareAccessRequestSchema.safeParse({ token: TOKEN, shareId: "x" }).success).toBe(false);
    expect(shareAccessRequestSchema.safeParse({ token: TOKEN, intent: "delete" }).success).toBe(false);
    expect(shareAccessRequestSchema.safeParse({ token: TOKEN, password: "x".repeat(129) }).success).toBe(false);
  });
});

function share(overrides: Partial<ShareAccessRecord> = {}): ShareAccessRecord {
  return {
    id: "s1",
    user_id: "owner",
    password_hash: null,
    expires_at: new Date(NOW.getTime() + HOUR).toISOString(),
    revoked_at: null,
    allow_download: false,
    max_views: null,
    view_count: 0,
    ...overrides,
  };
}

describe("decideShareAccess", () => {
  const base = { now: NOW, intent: "view" as const, passwordProvided: false };

  it("allows an active share without a password", () => {
    expect(decideShareAccess({ ...base, share: share() })).toEqual({ kind: "allow" });
  });

  it("denies unknown shares without logging", () => {
    expect(decideShareAccess({ ...base, share: null })).toEqual({ kind: "deny", status: "not_found", log: null });
  });

  it("checks revocation before expiry", () => {
    const decision = decideShareAccess({
      ...base,
      share: share({ revoked_at: NOW.toISOString(), expires_at: new Date(NOW.getTime() - HOUR).toISOString() }),
    });
    expect(decision).toEqual({ kind: "deny", status: "revoked", log: "denied_revoked" });
  });

  it("treats the exact expiry instant as expired", () => {
    expect(decideShareAccess({ ...base, share: share({ expires_at: NOW.toISOString() }) })).toEqual({
      kind: "deny",
      status: "expired",
      log: "denied_expired",
    });
  });

  it("denies views once the limit is used up", () => {
    expect(decideShareAccess({ ...base, share: share({ max_views: 3, view_count: 2 }) })).toEqual({ kind: "allow" });
    expect(decideShareAccess({ ...base, share: share({ max_views: 3, view_count: 3 }) })).toEqual({
      kind: "deny",
      status: "exhausted",
      log: "denied_expired",
    });
  });

  it("asks for a password, then requires verification", () => {
    const protectedShare = share({ password_hash: "scrypt$..." });
    expect(decideShareAccess({ ...base, share: protectedShare })).toEqual({ kind: "password_required" });
    expect(decideShareAccess({ ...base, share: protectedShare, passwordProvided: true })).toEqual({ kind: "verify_password" });
  });

  it("gates download logging on allow_download, not on the view limit", () => {
    const download = { ...base, intent: "download" as const };
    expect(decideShareAccess({ ...download, share: share() })).toEqual({ kind: "deny", status: "download_not_allowed", log: null });
    expect(decideShareAccess({ ...download, share: share({ allow_download: true, max_views: 1, view_count: 1 }) })).toEqual({
      kind: "allow",
    });
    expect(decideShareAccess({ ...download, share: share({ allow_download: true, revoked_at: NOW.toISOString() }) })).toMatchObject({
      status: "revoked",
    });
  });
});

describe("coarseDevice", () => {
  it.each([
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Chrome on Windows"],
    ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0", "Edge on Windows"],
    ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1", "Safari on iOS"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 14.6; rv:133.0) Gecko/20100101 Firefox/133.0", "Firefox on macOS"],
    ["Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0 Mobile Safari/537.36", "Samsung Internet on Android"],
    ["curl/8.5.0", "Automated client"],
    ["", "Unknown device"],
  ])("maps %s", (ua, expected) => {
    const device = coarseDevice(ua);
    expect(device).toBe(expected);
    expect(device.length).toBeLessThanOrEqual(64);
  });
});
