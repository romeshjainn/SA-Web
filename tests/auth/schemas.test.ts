import { describe, expect, it } from "vitest";
import {
  callbackQuerySchema,
  confirmQuerySchema,
  fieldErrorsOf,
  forgotPasswordSchema,
  formDataToObject,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
} from "@/lib/auth/schemas";

const strong = "correct horse battery";

describe("loginSchema", () => {
  it("normalizes email", () => {
    const result = loginSchema.parse({ email: "  Me@Example.COM ", password: "x" });
    expect(result.email).toBe("me@example.com");
  });

  it("rejects missing or invalid fields with field errors", () => {
    const result = loginSchema.safeParse({ email: "nope", password: "" });
    expect(result.success).toBe(false);
    if (!result.success) {
      const errors = fieldErrorsOf(result.error);
      expect(errors.email).toBe("Enter a valid email address.");
      expect(errors.password).toBe("Enter your password.");
    }
  });

  it("ignores a malformed next value instead of failing", () => {
    const result = loginSchema.parse({ email: "a@b.co", password: "x", next: "x".repeat(5000) });
    expect(result.next).toBeUndefined();
  });

  it("does not echo the password in issues", () => {
    const result = loginSchema.safeParse({ email: "bad", password: "s3cret-value" });
    expect(JSON.stringify(result.error?.issues)).not.toContain("s3cret-value");
  });
});

describe("signUpSchema", () => {
  it("accepts a valid sign-up", () => {
    expect(signUpSchema.safeParse({ email: "a@b.co", password: strong, confirmPassword: strong }).success).toBe(true);
  });

  it("requires at least 12 characters", () => {
    const result = signUpSchema.safeParse({ email: "a@b.co", password: "short", confirmPassword: "short" });
    expect(result.success).toBe(false);
    if (!result.success) expect(fieldErrorsOf(result.error).password).toBe("Use at least 12 characters.");
  });

  it("caps password at 72 bytes", () => {
    const long = "é".repeat(40);
    expect(signUpSchema.safeParse({ email: "a@b.co", password: long, confirmPassword: long }).success).toBe(false);
  });

  it("requires matching confirmation", () => {
    const result = signUpSchema.safeParse({ email: "a@b.co", password: strong, confirmPassword: `${strong}!` });
    expect(result.success).toBe(false);
    if (!result.success) expect(fieldErrorsOf(result.error).confirmPassword).toBe("Passwords don't match.");
  });
});

describe("forgot/reset schemas", () => {
  it("validates forgot-password email", () => {
    expect(forgotPasswordSchema.safeParse({ email: "a@b.co" }).success).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "" }).success).toBe(false);
  });

  it("validates reset password", () => {
    expect(resetPasswordSchema.safeParse({ password: strong, confirmPassword: strong }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: strong, confirmPassword: "other" }).success).toBe(false);
  });
});

describe("query schemas", () => {
  it("accepts known OTP types only", () => {
    expect(confirmQuerySchema.safeParse({ token_hash: "abc", type: "signup" }).success).toBe(true);
    expect(confirmQuerySchema.safeParse({ token_hash: "abc", type: "recovery" }).success).toBe(true);
    expect(confirmQuerySchema.safeParse({ token_hash: "abc", type: "sms" }).success).toBe(false);
    expect(confirmQuerySchema.safeParse({ type: "signup" }).success).toBe(false);
  });

  it("requires a code for the callback", () => {
    expect(callbackQuerySchema.safeParse({ code: "abc", next: "/x" }).success).toBe(true);
    expect(callbackQuerySchema.safeParse({}).success).toBe(false);
  });
});

describe("formDataToObject", () => {
  it("reads only string values for the given keys", () => {
    const formData = new FormData();
    formData.set("email", "a@b.co");
    formData.set("extra", "ignored");
    formData.set("file", new Blob(["x"]));
    expect(formDataToObject(formData, ["email", "file", "missing"])).toEqual({ email: "a@b.co", file: undefined, missing: undefined });
  });
});
