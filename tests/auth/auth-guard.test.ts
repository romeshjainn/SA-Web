import { describe, expect, it } from "vitest";
import {
  checkAuthRateLimit,
  createSignInDeviceToken,
  matchesInitialPassword,
  ownerSubject,
  SIGN_IN_DEVICE_LIMIT,
  SIGN_IN_IP_LIMIT,
  SIGN_IN_OWNER_LIMIT,
  signInDeviceHash,
  type RateLimiter,
} from "@/app/(auth)/_lib/auth-guard";

function fakeLimiter() {
  const counts = new Map<string, number>();
  const calls: Array<{ key: string; max: number; windowSeconds: number }> = [];
  const limiter: RateLimiter = async (key, max, windowSeconds) => {
    calls.push({ key, max, windowSeconds });
    const next = (counts.get(key) ?? 0) + 1;
    counts.set(key, next);
    return next <= max;
  };
  return { limiter, calls };
}

const subjects = { ipHash: "iphash", ownerHash: "ownerhash" };

describe("checkAuthRateLimit", () => {
  it("checks the ip bucket, then the owner bucket", async () => {
    const { limiter, calls } = fakeLimiter();
    expect(await checkAuthRateLimit(subjects, limiter)).toBe("ok");
    expect(calls).toEqual([
      { key: "auth:sign-in:ip:iphash", ...SIGN_IN_IP_LIMIT },
      { key: "auth:sign-in:owner:ownerhash", ...SIGN_IN_OWNER_LIMIT },
    ]);
  });

  it("limits repeated guesses even from many addresses", async () => {
    const { limiter } = fakeLimiter();
    for (let i = 0; i < SIGN_IN_OWNER_LIMIT.max; i += 1) {
      expect(await checkAuthRateLimit({ ipHash: `ip${i}`, ownerHash: "owner" }, limiter)).toBe("ok");
    }
    expect(await checkAuthRateLimit({ ipHash: "fresh-ip", ownerHash: "owner" }, limiter)).toBe("limited");
  });

  it("limits one address without touching the owner bucket", async () => {
    const { limiter, calls } = fakeLimiter();
    for (let i = 0; i < SIGN_IN_IP_LIMIT.max; i += 1) await checkAuthRateLimit({ ipHash: "spray", ownerHash: `o${i}` }, limiter);
    const before = calls.length;
    expect(await checkAuthRateLimit({ ipHash: "spray", ownerHash: "new" }, limiter)).toBe("limited");
    expect(calls.length).toBe(before + 1);
  });

  it("fails closed when the limiter errors", async () => {
    const failing: RateLimiter = async () => {
      throw new Error("db down");
    };
    expect(await checkAuthRateLimit(subjects, failing)).toBe("unavailable");
  });
});

describe("matchesInitialPassword", () => {
  it("accepts only the exact value", () => {
    expect(matchesInitialPassword("First-Pass-1", "First-Pass-1")).toBe(true);
    for (const wrong of ["", "first-pass-1", "First-Pass-1 ", "First-Pass-"]) expect(matchesInitialPassword(wrong, "First-Pass-1")).toBe(false);
  });
});

describe("ownerSubject", () => {
  it("changes when the password changes, so remembered devices are forgotten", () => {
    const before = ownerSubject("s".repeat(32), { loginEmail: "o@vault.invalid", passwordSetAt: "2026-01-01" });
    const after = ownerSubject("s".repeat(32), { loginEmail: "o@vault.invalid", passwordSetAt: "2026-02-01" });
    expect(after).not.toBe(before);
    expect(signInDeviceHash("s".repeat(32), after, createSignInDeviceToken("s".repeat(32), before))).toBeNull();
  });
});

describe("sign-in device cookie", () => {
  const secret = "s".repeat(32);

  it("keeps the owner's remembered device signing in while the owner bucket is exhausted", async () => {
    const { limiter } = fakeLimiter();
    for (let i = 0; i < SIGN_IN_OWNER_LIMIT.max + 5; i += 1) {
      await checkAuthRateLimit({ ipHash: `attacker${i}`, ownerHash: "victim" }, limiter);
    }
    expect(await checkAuthRateLimit({ ipHash: "elsewhere", ownerHash: "victim" }, limiter)).toBe("limited");

    const deviceHash = signInDeviceHash(secret, "victim", createSignInDeviceToken(secret, "victim"));
    expect(deviceHash).toMatch(/^[0-9a-f]{64}$/);
    expect(await checkAuthRateLimit({ ipHash: "owner", ownerHash: "victim", deviceHash }, limiter)).toBe("ok");
  });

  it("limits attempts per remembered device and never consumes the shared owner bucket", async () => {
    const { limiter, calls } = fakeLimiter();
    const deviceHash = signInDeviceHash(secret, "victim", createSignInDeviceToken(secret, "victim"));
    for (let i = 0; i < SIGN_IN_DEVICE_LIMIT.max; i += 1) {
      expect(await checkAuthRateLimit({ ipHash: `ip${i}`, ownerHash: "victim", deviceHash }, limiter)).toBe("ok");
    }
    expect(await checkAuthRateLimit({ ipHash: "ip-x", ownerHash: "victim", deviceHash }, limiter)).toBe("limited");
    expect(calls.some((call) => call.key.startsWith("auth:sign-in:owner:"))).toBe(false);
  });

  it("rejects tokens that are forged, bound to another subject, signed with another secret or malformed", () => {
    const token = createSignInDeviceToken(secret, "victim");
    const [nonce] = token.split(".");
    expect(signInDeviceHash(secret, "victim", token)).not.toBeNull();
    expect(signInDeviceHash(secret, "other", token)).toBeNull();
    expect(signInDeviceHash("t".repeat(32), "victim", token)).toBeNull();
    expect(signInDeviceHash(secret, "victim", `${nonce}.${"A".repeat(43)}`)).toBeNull();
    expect(signInDeviceHash(secret, "victim", `${token}.x`)).toBeNull();
    expect(signInDeviceHash(secret, "victim", "")).toBeNull();
    expect(signInDeviceHash(secret, "victim", undefined)).toBeNull();
    expect(signInDeviceHash(secret, "victim", null)).toBeNull();
  });

  it("derives a distinct, stable bucket per device", () => {
    const a = createSignInDeviceToken(secret, "victim");
    const b = createSignInDeviceToken(secret, "victim");
    expect(signInDeviceHash(secret, "victim", a)).toBe(signInDeviceHash(secret, "victim", a));
    expect(signInDeviceHash(secret, "victim", a)).not.toBe(signInDeviceHash(secret, "victim", b));
  });
});
