import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { getServerConfig } from "@/core/config/server";
import { fromB64url, toB64url } from "./bytes";

/**
 * Opaque session tokens (AUTH_DESIGN §3): 32 random bytes, base64url in the cookie, SHA-256 in
 * the DB. Cookie: HttpOnly; SameSite=Strict; Path=/; Secure + `__Host-` prefix in production.
 * Max-Age = absolute lifetime (7 d); idle expiry (12 h) is enforced server-side.
 */
export const SESSION_TOKEN_BYTES = 32;
export const SESSION_ABSOLUTE_SECONDS = 7 * 24 * 60 * 60;

export interface CookieSettings {
  name: "__Host-pv_session" | "pv_session";
  secure: boolean;
}

export function cookieSettingsFor(nodeEnv: string): CookieSettings {
  return nodeEnv === "production" ? { name: "__Host-pv_session", secure: true } : { name: "pv_session", secure: false };
}

export function currentCookieSettings(): CookieSettings {
  return cookieSettingsFor(getServerConfig().nodeEnv);
}

export function newSessionToken(): { token: string; hash: Buffer } {
  const raw = randomBytes(SESSION_TOKEN_BYTES);
  return { token: toB64url(raw), hash: hashToken(raw) };
}

export function hashToken(raw: Uint8Array): Buffer {
  return createHash("sha256").update(raw).digest();
}

export function buildSessionCookie(token: string, settings: CookieSettings = currentCookieSettings()): string {
  return [
    `${settings.name}=${token}`,
    "Path=/",
    `Max-Age=${SESSION_ABSOLUTE_SECONDS}`,
    "HttpOnly",
    "SameSite=Strict",
    ...(settings.secure ? ["Secure"] : []),
  ].join("; ");
}

export function buildClearedSessionCookie(settings: CookieSettings = currentCookieSettings()): string {
  return [`${settings.name}=`, "Path=/", "Max-Age=0", "HttpOnly", "SameSite=Strict", ...(settings.secure ? ["Secure"] : [])].join(
    "; ",
  );
}

/**
 * Reads the session cookie and returns SHA-256(token), or undefined when absent or malformed.
 * Only the cookie name for the current environment is accepted.
 */
export function readSessionTokenHash(request: Request, settings: CookieSettings = currentCookieSettings()): Buffer | undefined {
  const header = request.headers.get("cookie");
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    if (part.slice(0, eq).trim() !== settings.name) continue;
    const raw = fromB64url(part.slice(eq + 1).trim());
    if (!raw || raw.length !== SESSION_TOKEN_BYTES) return undefined;
    return hashToken(raw);
  }
  return undefined;
}
