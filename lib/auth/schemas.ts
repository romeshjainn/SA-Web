import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_BYTES = 72;
export const PASSWORD_HINT = `At least ${PASSWORD_MIN_LENGTH} characters, with upper and lowercase letters and a number.`;

const encoder = new TextEncoder();

export const currentPassword = z
  .string({ error: "Enter your password." })
  .min(1, { error: "Enter your password." })
  .max(1024, { error: "That password is incorrect." });

export const newPassword = z
  .string({ error: "Choose a password." })
  .min(PASSWORD_MIN_LENGTH, { error: `Use at least ${PASSWORD_MIN_LENGTH} characters.` })
  .refine((value) => encoder.encode(value).length <= PASSWORD_MAX_BYTES, {
    error: `Use at most ${PASSWORD_MAX_BYTES} characters.`,
  })
  .refine((value) => /[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value), {
    error: "Use upper- and lowercase letters and at least one number.",
  });

const next = z.string().max(2048).optional().catch(undefined);

export const loginSchema = z.object({ password: currentPassword, next });

export const setupPasswordSchema = z
  .object({ initialPassword: currentPassword, password: newPassword, confirmPassword: z.string({ error: "Confirm your password." }), next })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords don't match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.password !== data.initialPassword, {
    error: "Choose a password that's different from the initial one.",
    path: ["password"],
  });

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
