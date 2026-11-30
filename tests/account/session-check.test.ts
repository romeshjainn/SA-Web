import { describe, expect, it } from "vitest";
import { classifyAuthError, classifyUserCheck, isSessionRevokedError, sessionIdFromAccessToken } from "@/lib/auth/session-check";

const SESSION = "0b7f6c1e-3a2d-4e5f-8a9b-1c2d3e4f5a6b";

function token(payload: unknown) {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "ES256" })}.${encode(payload)}.signature`;
}

describe("classifyUserCheck", () => {
  it("accepts a user confirmed by the auth server", () => {
    expect(classifyUserCheck({ id: "u" }, null)).toBe("valid");
    expect(classifyUserCheck(null, null)).toBe("missing");
  });

  it("treats a deleted or expired session as revoked", () => {
    expect(classifyAuthError({ name: "AuthApiError", status: 403, code: "session_not_found" })).toBe("revoked");
    expect(classifyAuthError({ name: "AuthApiError", status: 400, code: "refresh_token_not_found" })).toBe("revoked");
    expect(classifyAuthError({ name: "AuthApiError", status: 401, code: null })).toBe("revoked");
    expect(classifyAuthError({ name: "AuthApiError", status: 404, code: "user_not_found" })).toBe("revoked");
  });

  it("distinguishes no session from outages", () => {
    expect(classifyAuthError({ name: "AuthSessionMissingError", status: 400 })).toBe("missing");
    expect(classifyAuthError({ name: "AuthRetryableFetchError", status: 0 })).toBe("unavailable");
    expect(classifyAuthError({ name: "AuthApiError", status: 503 })).toBe("unavailable");
    expect(classifyAuthError({ name: "AuthApiError", status: 429, code: "over_request_rate_limit" })).toBe("unavailable");
  });
});

describe("isSessionRevokedError", () => {
  it("matches only the database revocation marker", () => {
    expect(isSessionRevokedError({ code: "42501", message: "VAULT_SESSION_REVOKED" })).toBe(true);
    expect(isSessionRevokedError({ code: "42501", message: "new row violates row-level security policy" })).toBe(false);
    expect(isSessionRevokedError(null)).toBe(false);
  });
});

describe("sessionIdFromAccessToken", () => {
  it("reads a uuid session_id claim", () => {
    expect(sessionIdFromAccessToken(token({ sub: "u", session_id: SESSION.toUpperCase() }))).toBe(SESSION);
  });

  it("rejects malformed tokens and claims", () => {
    expect(sessionIdFromAccessToken(undefined)).toBeNull();
    expect(sessionIdFromAccessToken("not-a-jwt")).toBeNull();
    expect(sessionIdFromAccessToken("a.%%%.c")).toBeNull();
    expect(sessionIdFromAccessToken(token({ session_id: "x or 1=1" }))).toBeNull();
    expect(sessionIdFromAccessToken(token({ session_id: 7 }))).toBeNull();
    expect(sessionIdFromAccessToken(`${"a".repeat(9000)}.b.c`)).toBeNull();
  });
});
