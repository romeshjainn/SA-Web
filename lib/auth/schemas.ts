import { z } from "zod";
import { assertKdfParams } from "@/lib/crypto/kdf";
import type { KdfParams } from "@/lib/crypto/types";
import { LOGIN_VERIFIER_RE } from "@/lib/auth/login-verifier";

export const currentPassword = z
  .string({ error: "Enter your password." })
  .min(1, { error: "Enter your password." })
  .max(1024, { error: "That password is incorrect." });

export const loginVerifier = z
  .string({ error: "Choose a password." })
  .regex(LOGIN_VERIFIER_RE, { error: "Reload the page and try again." });

export const loginKdf = z
  .string({ error: "Reload the page and try again." })
  .max(512, { error: "Reload the page and try again." })
  .transform((value, ctx): KdfParams => {
    try {
      const parsed: unknown = JSON.parse(value);
      assertKdfParams(parsed);
      const { alg, v, memoryKiB, iterations, parallelism, salt } = parsed;
      return { alg, v, memoryKiB, iterations, parallelism, salt };
    } catch {
      ctx.addIssue({ code: "custom", message: "Reload the page and try again." });
      return z.NEVER;
    }
  });

const next = z.string().max(2048).optional().catch(undefined);

export const loginSchema = z.object({ password: currentPassword, next });

export const setupPasswordSchema = z.object({ initialPassword: currentPassword, password: loginVerifier, loginKdf, next });

export function formDataToObject(formData: FormData, keys: readonly string[]) {
  const result: Record<string, string | undefined> = {};
  for (const key of keys) {
    const value = formData.get(key);
    result[key] = typeof value === "string" ? value : undefined;
  }
  return result;
}

export function fieldErrorsOf<T>(error: z.ZodError<T>) {
  const flattened = z.flattenError(error).fieldErrors as Record<string, string[] | undefined>;
  const result: Record<string, string> = {};
  for (const [key, messages] of Object.entries(flattened)) {
    if (messages?.[0]) result[key] = messages[0];
  }
  return result;
}
