import { describe, expect, it } from "vitest";
import { authNoticeFor, classifyPasswordError, sessionEndedPath } from "@/lib/auth/messages";

describe("classifyPasswordError", () => {
  it("separates wrong passwords from limits and outages", () => {
    expect(classifyPasswordError({ code: "invalid_credentials", status: 400 })).toBe("wrong");
    expect(classifyPasswordError({ status: 400 })).toBe("wrong");
    expect(classifyPasswordError({ status: 429 })).toBe("rate_limited");
    expect(classifyPasswordError({ code: "over_request_rate_limit" })).toBe("rate_limited");
    expect(classifyPasswordError({ status: 0 })).toBe("unavailable");
    expect(classifyPasswordError({ status: 500 })).toBe("unavailable");
    expect(classifyPasswordError({ status: 400, code: "email_provider_disabled" })).toBe("misconfigured");
  });
});

describe("authNoticeFor", () => {
  it("returns notices for known params only", () => {
    expect(authNoticeFor({ signedOut: "1" })?.tone).toBe("success");
    expect(authNoticeFor({ signedOut: "<script>" })).toBeNull();
    expect(authNoticeFor({})).toBeNull();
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
