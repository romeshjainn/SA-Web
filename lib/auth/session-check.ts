export type AuthCheck = "valid" | "missing" | "revoked" | "unavailable";

type AuthErrorLike = { name?: string | null; status?: number | null; code?: string | null } | null | undefined;

const REVOKED_CODES = new Set([
  "session_not_found",
  "session_expired",
  "refresh_token_not_found",
  "refresh_token_already_used",
  "bad_jwt",
  "user_not_found",
  "user_banned",
  "no_authorization",
]);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function classifyAuthError(error: AuthErrorLike): Exclude<AuthCheck, "valid"> {
  if (!error) return "missing";
  if (error.name === "AuthSessionMissingError") return "missing";
  const status = error.status ?? undefined;
  if (error.name === "AuthRetryableFetchError" || status === 0 || status === 429 || (status !== undefined && status >= 500)) {
    return "unavailable";
  }
  if (error.code && REVOKED_CODES.has(error.code)) return "revoked";
  if (status !== undefined && status >= 400 && status < 500) return "revoked";
  return "unavailable";
}

export function classifyUserCheck(user: { id?: string } | null | undefined, error: AuthErrorLike): AuthCheck {
  if (error) return classifyAuthError(error);
  return user?.id ? "valid" : "missing";
}

export function isSessionRevokedError(error: { code?: string | null; message?: string | null } | null | undefined): boolean {
  if (!error) return false;
  return (error.message ?? "").includes("VAULT_SESSION_REVOKED");
}

function decodeBase64Url(segment: string): string | null {
  try {
    const base64 = segment.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(segment.length / 4) * 4, "=");
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

export function sessionIdFromAccessToken(token: string | null | undefined): string | null {
  if (!token || token.length > 8192) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const json = decodeBase64Url(parts[1]);
  if (!json) return null;
  try {
    const payload = JSON.parse(json) as { session_id?: unknown };
    return typeof payload.session_id === "string" && UUID_RE.test(payload.session_id) ? payload.session_id.toLowerCase() : null;
  } catch {
    return null;
  }
}
