import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type RateLimitWindow = { max: number; windowSeconds: number };

export type RateLimiter = (key: string, max: number, windowSeconds: number) => Promise<boolean>;

export type AuthRateLimitOutcome = "ok" | "limited" | "unavailable";

export const SIGN_IN_IP_LIMIT: RateLimitWindow = { max: 30, windowSeconds: 300 };
export const SIGN_IN_OWNER_LIMIT: RateLimitWindow = { max: 10, windowSeconds: 900 };
export const SIGN_IN_DEVICE_LIMIT: RateLimitWindow = { max: 10, windowSeconds: 900 };

export const SIGN_IN_DEVICE_COOKIE = "vault_sign_in_device";
export const SIGN_IN_DEVICE_COOKIE_MAX_AGE_SECONDS = 180 * 86_400;

const DEVICE_NONCE_RE = /^[A-Za-z0-9_-]{22}$/;
const DEVICE_MAC_RE = /^[A-Za-z0-9_-]{43}$/;

export function ownerSubject(secret: string, owner: { loginEmail: string; passwordSetAt: string | null }): string {
  return createHmac("sha256", secret).update(`owner:v1:${owner.loginEmail}:${owner.passwordSetAt ?? "setup"}`, "utf8").digest("hex");
}

function deviceMac(secret: string, subject: string, nonce: string): Buffer {
  return createHmac("sha256", secret).update(`sign-in-device:v1:${subject}:${nonce}`, "utf8").digest();
}

export function createSignInDeviceToken(secret: string, subject: string, nonce: string = randomBytes(16).toString("base64url")): string {
  return `${nonce}.${deviceMac(secret, subject, nonce).toString("base64url")}`;
}

export function signInDeviceHash(secret: string, subject: string, token: string | null | undefined): string | null {
  if (typeof token !== "string") return null;
  const [nonce, mac, extra] = token.split(".");
  if (extra !== undefined || !nonce || !mac || !DEVICE_NONCE_RE.test(nonce) || !DEVICE_MAC_RE.test(mac)) return null;
  const expected = deviceMac(secret, subject, nonce);
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return createHmac("sha256", secret).update(`sign-in-device-key:v1:${nonce}`, "utf8").digest("hex");
}

export async function checkAuthRateLimit(
  subjects: { ipHash: string; ownerHash: string; deviceHash?: string | null },
  limiter: RateLimiter,
): Promise<AuthRateLimitOutcome> {
  try {
    if (!(await limiter(`auth:sign-in:ip:${subjects.ipHash}`, SIGN_IN_IP_LIMIT.max, SIGN_IN_IP_LIMIT.windowSeconds))) return "limited";
    const allowed = subjects.deviceHash
      ? await limiter(`auth:sign-in:device:${subjects.deviceHash}`, SIGN_IN_DEVICE_LIMIT.max, SIGN_IN_DEVICE_LIMIT.windowSeconds)
      : await limiter(`auth:sign-in:owner:${subjects.ownerHash}`, SIGN_IN_OWNER_LIMIT.max, SIGN_IN_OWNER_LIMIT.windowSeconds);
    return allowed ? "ok" : "limited";
  } catch {
    return "unavailable";
  }
}

export function matchesInitialPassword(candidate: string, initial: string): boolean {
  const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();
  return timingSafeEqual(digest(candidate), digest(initial));
}
