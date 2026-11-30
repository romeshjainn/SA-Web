import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_BYTES = 72;

const encoder = new TextEncoder();

const email = z
  .string({ error: "Enter your email address." })
  .trim()
  .toLowerCase()
  .min(1, { error: "Enter your email address." })
  .max(254, { error: "Enter a valid email address." })
  .pipe(z.email({ error: "Enter a valid email address." }));

const loginPassword = z
  .string({ error: "Enter your password." })
  .min(1, { error: "Enter your password." })
  .max(1024, { error: "Email or password is incorrect." });

const newPassword = z
  .string({ error: "Choose a password." })
  .min(PASSWORD_MIN_LENGTH, { error: `Use at least ${PASSWORD_MIN_LENGTH} characters.` })
  .refine((value) => encoder.encode(value).length <= PASSWORD_MAX_BYTES, {
    error: `Use at most ${PASSWORD_MAX_BYTES} characters.`,
  });

const next = z.string().max(2048).optional().catch(undefined);

export const loginSchema = z.object({ email, password: loginPassword, next });

export const signUpSchema = z
  .object({ email, password: newPassword, confirmPassword: z.string({ error: "Confirm your password." }), next })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords don't match.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword: z.string({ error: "Confirm your password." }) })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords don't match.",
    path: ["confirmPassword"],
  });

export const EMAIL_OTP_TYPES = ["signup", "invite", "magiclink", "recovery", "email_change", "email"] as const;

export const confirmQuerySchema = z.object({
  token_hash: z.string().min(1).max(512),
  type: z.enum(EMAIL_OTP_TYPES),
  next: z.string().max(2048).optional().catch(undefined),
});

export const callbackQuerySchema = z.object({
  code: z.string().min(1).max(512),
  next: z.string().max(2048).optional().catch(undefined),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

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
