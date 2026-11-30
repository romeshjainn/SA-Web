import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export type AuthRateLimitFlow = "sign-in" | "sign-up" | "reset-request";

export type RateLimitWindow = { max: number; windowSeconds: number };

export type RateLimiter = (key: string, max: number, windowSeconds: number) => Promise<boolean>;

export type AuthRateLimitOutcome = "ok" | "limited" | "unavailable";

export const AUTH_RATE_LIMITS: Record<AuthRateLimitFlow, { ip: RateLimitWindow; email: RateLimitWindow }> = {
  "sign-in": { ip: { max: 30, windowSeconds: 300 }, email: { max: 10, windowSeconds: 900 } },
  "sign-up": { ip: { max: 5, windowSeconds: 3600 }, email: { max: 3, windowSeconds: 3600 } },
  "reset-request": { ip: { max: 10, windowSeconds: 900 }, email: { max: 3, windowSeconds: 900 } },
};

export const SIGN_IN_DEVICE_LIMIT: RateLimitWindow = { max: 10, windowSeconds: 900 };

export const SIGN_IN_DEVICE_COOKIE = "vault_sign_in_device";
export const SIGN_IN_DEVICE_COOKIE_MAX_AGE_SECONDS = 180 * 86_400;

const DEVICE_NONCE_RE = /^[A-Za-z0-9_-]{22}$/;
const DEVICE_MAC_RE = /^[A-Za-z0-9_-]{43}$/;

function deviceMac(secret: string, emailHash: string, nonce: string): Buffer {
  return createHmac("sha256", secret).update(`sign-in-device:v1:${emailHash}:${nonce}`, "utf8").digest();
}

export function createSignInDeviceToken(secret: string, emailHash: string, nonce: string = randomBytes(16).toString("base64url")): string {
  return `${nonce}.${deviceMac(secret, emailHash, nonce).toString("base64url")}`;
}

export function signInDeviceHash(secret: string, emailHash: string, token: string | null | undefined): string | null {
  if (typeof token !== "string") return null;
  const [nonce, mac, extra] = token.split(".");
  if (extra !== undefined || !nonce || !mac || !DEVICE_NONCE_RE.test(nonce) || !DEVICE_MAC_RE.test(mac)) return null;
  const expected = deviceMac(secret, emailHash, nonce);
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return createHmac("sha256", secret).update(`sign-in-device-key:v1:${nonce}`, "utf8").digest("hex");
}

export const RECOVERY_SESSION_MAX_AGE_SECONDS = 3600;

const RECOVERY_METHODS = new Set(["recovery", "otp", "magiclink"]);

export async function checkAuthRateLimit(
  flow: AuthRateLimitFlow,
  subjects: { ipHash: string; emailHash: string; deviceHash?: string | null },
  limiter: RateLimiter,
): Promise<AuthRateLimitOutcome> {
  const limits = AUTH_RATE_LIMITS[flow];
  try {
    if (!(await limiter(`auth:${flow}:ip:${subjects.ipHash}`, limits.ip.max, limits.ip.windowSeconds))) return "limited";
    if (flow === "sign-in" && subjects.deviceHash) {
      const allowed = await limiter(`auth:${flow}:device:${subjects.deviceHash}`, SIGN_IN_DEVICE_LIMIT.max, SIGN_IN_DEVICE_LIMIT.windowSeconds);
      return allowed ? "ok" : "limited";
    }
    if (!(await limiter(`auth:${flow}:email:${subjects.emailHash}`, limits.email.max, limits.email.windowSeconds))) {
      return "limited";
    }
    return "ok";
  } catch {
    return "unavailable";
  }
}

export function isFreshRecoverySession(
  claims: { amr?: unknown } | null | undefined,
  nowSeconds: number,
  maxAgeSeconds: number = RECOVERY_SESSION_MAX_AGE_SECONDS,
): boolean {
  const amr = claims?.amr;
  if (!Array.isArray(amr)) return false;
  return amr.some((entry: unknown) => {
    if (!entry || typeof entry !== "object") return false;
    const { method, timestamp } = entry as { method?: unknown; timestamp?: unknown };
    if (typeof method !== "string" || !RECOVERY_METHODS.has(method)) return false;
    if (typeof timestamp !== "number" || !Number.isFinite(timestamp)) return false;
    return timestamp <= nowSeconds + 60 && nowSeconds - timestamp <= maxAgeSeconds;
  });
}
