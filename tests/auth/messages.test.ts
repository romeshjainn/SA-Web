import { describe, expect, it } from "vitest";
import { destinationAfterVerify } from "@/lib/auth/callback";
import { AUTH_MESSAGES, authErrorMessage, authNoticeFor, sessionEndedPath } from "@/lib/auth/messages";

describe("authErrorMessage", () => {
  it("uses one message for unknown users and wrong passwords", () => {
    expect(authErrorMessage("sign-in", { code: "invalid_credentials", status: 400 })).toBe(AUTH_MESSAGES.invalidCredentials);
    expect(authErrorMessage("sign-in", { code: "user_not_found", status: 400 })).toBe(AUTH_MESSAGES.invalidCredentials);
    expect(authErrorMessage("sign-in", { status: 400 })).toBe(AUTH_MESSAGES.invalidCredentials);
  });

  it("maps rate limits and outages", () => {
    expect(authErrorMessage("sign-in", { status: 429 })).toBe(AUTH_MESSAGES.rateLimited);
    expect(authErrorMessage("reset-request", { code: "over_email_send_rate_limit", status: 429 })).toBe(AUTH_MESSAGES.rateLimited);
    expect(authErrorMessage("sign-up", { name: "AuthRetryableFetchError", status: 0 })).toBe(AUTH_MESSAGES.unavailable);
  });

  it("keeps reset-request errors generic", () => {
    expect(authErrorMessage("reset-request", { code: "user_not_found", status: 400 })).toBe(AUTH_MESSAGES.generic);
  });

  it("explains password policy failures", () => {
    expect(authErrorMessage("sign-up", { code: "weak_password", status: 422 })).toBe(AUTH_MESSAGES.weakPassword);
    expect(authErrorMessage("sign-up", { code: "signup_disabled", status: 422 })).toBe(AUTH_MESSAGES.signupsClosed);
    expect(authErrorMessage("update-password", { code: "same_password", status: 422 })).toBe(AUTH_MESSAGES.samePassword);
    expect(authErrorMessage("update-password", { status: 401 })).toBe(AUTH_MESSAGES.resetSessionMissing);
  });
});

describe("authNoticeFor", () => {
  it("returns notices for known params only", () => {
    expect(authNoticeFor({ signedOut: "1" })?.tone).toBe("success");
    expect(authNoticeFor({ error: "link" })?.tone).toBe("error");
    expect(authNoticeFor({ error: "<script>" })).toBeNull();
    expect(authNoticeFor({})).toBeNull();
  });
});

describe("destinationAfterVerify", () => {
  it("routes recovery links to reset-password regardless of next", () => {
    expect(destinationAfterVerify("recovery", "//evil.example")).toBe("/reset-password");
  });

  it("sanitizes next for other types", () => {
    expect(destinationAfterVerify("signup", "/documents")).toBe("/documents");
    expect(destinationAfterVerify("email", "https://evil.example")).toBe("/");
  });
});

describe("session end notices", () => {
  it("tells the user why they were signed out", () => {
    expect(authNoticeFor({ reset: "1" })?.message).toMatch(/^Password changed — sign in again/);
    expect(authNoticeFor({ session: "ended" })).toMatchObject({ tone: "error", message: expect.stringMatching(/^Session ended/) });
    expect(authNoticeFor({ signedOut: "all" })?.message).toMatch(/signed out everywhere/);
    expect(authNoticeFor({ session: "other" })).toBeNull();
  });

  it("builds a sanitised session-ended login path", () => {
    expect(sessionEndedPath("/notes?id=1")).toBe(`/login?session=ended&next=${encodeURIComponent("/notes?id=1")}`);
    expect(sessionEndedPath("https://evil.example")).toBe("/login?session=ended");
    expect(sessionEndedPath(undefined)).toBe("/login?session=ended");
  });
});
