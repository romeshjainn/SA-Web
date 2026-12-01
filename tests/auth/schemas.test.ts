import { describe, expect, it } from "vitest";
import { fieldErrorsOf, formDataToObject, loginSchema, setupPasswordSchema } from "@/lib/auth/schemas";

const verifier = `Vk1${"a".repeat(43)}`;
const kdf = JSON.stringify({ alg: "argon2id", v: 19, memoryKiB: 65536, iterations: 3, parallelism: 1, salt: "AAAAAAAAAAAAAAAAAAAAAA" });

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
  const errorsFor = (password: string, loginKdf = kdf) => {
    const result = setupPasswordSchema.safeParse({ initialPassword: "Initial-Pass-1", password, loginKdf });
    return result.success ? null : fieldErrorsOf(result.error);
  };

  it("accepts a derived verifier with its KDF parameters", () => expect(errorsFor(verifier)).toBeNull());

  it("refuses a raw password", () => expect(errorsFor("Correct-horse-9")?.password).toBeTruthy());

  it("refuses malformed or weak KDF parameters", () => {
    expect(errorsFor(verifier, "{")?.loginKdf).toBeTruthy();
    expect(errorsFor(verifier, kdf.replace("65536", "8"))?.loginKdf).toBeTruthy();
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
