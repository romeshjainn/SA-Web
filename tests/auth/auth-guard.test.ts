import { describe, expect, it } from "vitest";
import {
  AUTH_RATE_LIMITS,
  checkAuthRateLimit,
  createSignInDeviceToken,
  isFreshRecoverySession,
  RECOVERY_SESSION_MAX_AGE_SECONDS,
  SIGN_IN_DEVICE_LIMIT,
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

const subjects = { ipHash: "iphash", emailHash: "emailhash" };

describe("checkAuthRateLimit", () => {
  it("checks the ip bucket, then the email bucket, with per-flow keys", async () => {
    const { limiter, calls } = fakeLimiter();
    expect(await checkAuthRateLimit("sign-in", subjects, limiter)).toBe("ok");
    expect(calls).toEqual([
      { key: "auth:sign-in:ip:iphash", ...AUTH_RATE_LIMITS["sign-in"].ip },
      { key: "auth:sign-in:email:emailhash", ...AUTH_RATE_LIMITS["sign-in"].email },
    ]);
  });

  it("limits repeated attempts against one email even from many addresses", async () => {
    const { limiter } = fakeLimiter();
    const max = AUTH_RATE_LIMITS["sign-in"].email.max;
    for (let i = 0; i < max; i += 1) {
      expect(await checkAuthRateLimit("sign-in", { ipHash: `ip${i}`, emailHash: "victim" }, limiter)).toBe("ok");
    }
    expect(await checkAuthRateLimit("sign-in", { ipHash: "fresh-ip", emailHash: "victim" }, limiter)).toBe("limited");
  });

  it("limits one address spraying many emails without touching the email bucket", async () => {
    const { limiter, calls } = fakeLimiter();
    const max = AUTH_RATE_LIMITS["reset-request"].ip.max;
    for (let i = 0; i < max; i += 1) {
      expect(await checkAuthRateLimit("reset-request", { ipHash: "spray", emailHash: `e${i}` }, limiter)).toBe("ok");
    }
    const before = calls.length;
    expect(await checkAuthRateLimit("reset-request", { ipHash: "spray", emailHash: "new" }, limiter)).toBe("limited");
    expect(calls.length).toBe(before + 1);
  });

  it("keeps flows independent", async () => {
    const { limiter } = fakeLimiter();
    for (let i = 0; i < AUTH_RATE_LIMITS["sign-up"].email.max; i += 1) await checkAuthRateLimit("sign-up", subjects, limiter);
    expect(await checkAuthRateLimit("sign-up", subjects, limiter)).toBe("limited");
    expect(await checkAuthRateLimit("sign-in", subjects, limiter)).toBe("ok");
  });

  it("fails closed when the limiter errors", async () => {
    const failing: RateLimiter = async () => {
      throw new Error("db down");
    };
    expect(await checkAuthRateLimit("sign-in", subjects, failing)).toBe("unavailable");
  });
});

describe("sign-in device cookie", () => {
  const secret = "s".repeat(32);

  it("keeps the owner's remembered device signing in while the email bucket is exhausted", async () => {
    const { limiter } = fakeLimiter();
    for (let i = 0; i < AUTH_RATE_LIMITS["sign-in"].email.max + 5; i += 1) {
      await checkAuthRateLimit("sign-in", { ipHash: `attacker${i}`, emailHash: "victim" }, limiter);
    }
    expect(await checkAuthRateLimit("sign-in", { ipHash: "elsewhere", emailHash: "victim" }, limiter)).toBe("limited");

    const deviceHash = signInDeviceHash(secret, "victim", createSignInDeviceToken(secret, "victim"));
    expect(deviceHash).toMatch(/^[0-9a-f]{64}$/);
    expect(await checkAuthRateLimit("sign-in", { ipHash: "owner", emailHash: "victim", deviceHash }, limiter)).toBe("ok");
  });

  it("limits attempts per remembered device and never consumes the shared email bucket", async () => {
    const { limiter, calls } = fakeLimiter();
    const deviceHash = signInDeviceHash(secret, "victim", createSignInDeviceToken(secret, "victim"));
    for (let i = 0; i < SIGN_IN_DEVICE_LIMIT.max; i += 1) {
      expect(await checkAuthRateLimit("sign-in", { ipHash: `ip${i}`, emailHash: "victim", deviceHash }, limiter)).toBe("ok");
    }
    expect(await checkAuthRateLimit("sign-in", { ipHash: "ip-x", emailHash: "victim", deviceHash }, limiter)).toBe("limited");
    expect(calls.some((call) => call.key.startsWith("auth:sign-in:email:"))).toBe(false);
  });

  it("ignores device hashes outside the sign-in flow", async () => {
    const { limiter, calls } = fakeLimiter();
    await checkAuthRateLimit("reset-request", { ...subjects, deviceHash: "d" }, limiter);
    expect(calls.map((call) => call.key)).toEqual(["auth:reset-request:ip:iphash", "auth:reset-request:email:emailhash"]);
  });

  it("rejects tokens that are forged, bound to another email, signed with another secret or malformed", () => {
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

describe("isFreshRecoverySession", () => {
  const now = 1_800_000_000;

  it("accepts a recent recovery, otp or magic link authentication", () => {
    for (const method of ["recovery", "otp", "magiclink"]) {
      expect(isFreshRecoverySession({ amr: [{ method, timestamp: now - 60 }] }, now)).toBe(true);
    }
  });

  it("rejects password sessions, so a stolen session cannot reset the password without the old one", () => {
    expect(isFreshRecoverySession({ amr: [{ method: "password", timestamp: now - 5 }] }, now)).toBe(false);
    expect(isFreshRecoverySession({ amr: [{ method: "oauth", timestamp: now - 5 }] }, now)).toBe(false);
  });

  it("rejects stale recovery sessions", () => {
    const stale = now - RECOVERY_SESSION_MAX_AGE_SECONDS - 1;
    expect(isFreshRecoverySession({ amr: [{ method: "recovery", timestamp: stale }] }, now)).toBe(false);
  });

  it("finds a fresh recovery entry among others", () => {
    const amr = [
      { method: "password", timestamp: now - 86_400 },
      { method: "recovery", timestamp: now - 30 },
    ];
    expect(isFreshRecoverySession({ amr }, now)).toBe(true);
  });

  it("rejects missing, malformed or future-dated claims", () => {
    expect(isFreshRecoverySession(null, now)).toBe(false);
    expect(isFreshRecoverySession({}, now)).toBe(false);
    expect(isFreshRecoverySession({ amr: ["recovery"] }, now)).toBe(false);
    expect(isFreshRecoverySession({ amr: [{ method: "recovery", timestamp: "now" }] }, now)).toBe(false);
    expect(isFreshRecoverySession({ amr: [{ method: "recovery", timestamp: now + 3600 }] }, now)).toBe(false);
  });
});
