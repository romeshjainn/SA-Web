import { describe, expect, it } from "vitest";
import { fieldErrorsOf, formDataToObject, loginSchema, setupPasswordSchema } from "@/lib/auth/schemas";

const strong = "Correct-horse-9";

describe("loginSchema", () => {
  it("needs only a password", () => {
    expect(loginSchema.safeParse({ password: "x" }).success).toBe(true);
    const result = loginSchema.safeParse({ password: "" });
    expect(result.success).toBe(false);
    if (!result.success) expect(fieldErrorsOf(result.error)).toEqual({ password: "Enter your password." });
  });

  it("ignores a malformed next value instead of failing", () => {
    expect(loginSchema.parse({ password: "x", next: "x".repeat(5000) }).next).toBeUndefined();
  });

  it("does not echo the password in issues", () => {
    const result = loginSchema.safeParse({ password: "s3cret-value".repeat(200) });
    expect(JSON.stringify(result.error?.issues)).not.toContain("s3cret-value");
  });
});

describe("setupPasswordSchema", () => {
  const errorsFor = (password: string, confirmPassword = password, initialPassword = "Initial-Pass-1") => {
    const result = setupPasswordSchema.safeParse({ initialPassword, password, confirmPassword });
    return result.success ? null : fieldErrorsOf(result.error);
  };

  it("accepts a strong, confirmed, different password", () => expect(errorsFor(strong)).toBeNull());

  it("enforces length, the bcrypt byte limit and character classes", () => {
    expect(errorsFor("Short-1")?.password).toBe("Use at least 12 characters.");
    expect(errorsFor(`Aa1${"é".repeat(40)}`)?.password).toBe("Use at most 72 characters.");
    expect(errorsFor("all lowercase words")?.password).toMatch(/upper- and lowercase/);
  });

  it("requires a matching confirmation and a change from the initial password", () => {
    expect(errorsFor(strong, `${strong}!`)?.confirmPassword).toBe("Passwords don't match.");
    expect(errorsFor(strong, strong, strong)?.password).toMatch(/different from the initial/);
  });
});

describe("formDataToObject", () => {
  it("reads only string values for the given keys", () => {
    const formData = new FormData();
    formData.set("password", "a");
    formData.set("extra", "ignored");
    formData.set("file", new Blob(["x"]));
    expect(formDataToObject(formData, ["password", "file", "missing"])).toEqual({ password: "a", file: undefined, missing: undefined });
  });
});
