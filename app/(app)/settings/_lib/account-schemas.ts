import { z } from "zod";
import { PASSWORD_MAX_BYTES, PASSWORD_MIN_LENGTH } from "@/lib/auth/schemas";

export const DELETE_CONFIRMATION = "DELETE";

const encoder = new TextEncoder();

const currentPassword = z
  .string({ error: "Enter your account password." })
  .min(1, { error: "Enter your account password." })
  .max(1024, { error: "That password is incorrect." });

const newPassword = z
  .string({ error: "Choose a new password." })
  .min(PASSWORD_MIN_LENGTH, { error: `Use at least ${PASSWORD_MIN_LENGTH} characters.` })
  .refine((value) => encoder.encode(value).length <= PASSWORD_MAX_BYTES, {
    error: `Use at most ${PASSWORD_MAX_BYTES} characters.`,
  })
  .refine((value) => /[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value), {
    error: "Use upper- and lowercase letters and at least one number.",
  });

export const changeAccountPasswordSchema = z
  .object({
    currentPassword,
    password: newPassword,
    confirmPassword: z.string({ error: "Confirm your new password." }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    error: "Passwords don't match.",
    path: ["confirmPassword"],
  })
  .refine((data) => data.password !== data.currentPassword, {
    error: "Choose a password that's different from your current one.",
    path: ["password"],
  });

export const deleteAccountSchema = z.object({
  password: currentPassword,
  confirmation: z
    .string({ error: `Type ${DELETE_CONFIRMATION} to confirm.` })
    .trim()
    .refine((value) => value === DELETE_CONFIRMATION, { error: `Type ${DELETE_CONFIRMATION} to confirm.` }),
});

export type SettingsActionState = {
  status: "idle" | "error" | "success";
  message?: string;
  code?: "revocation_failed";
  fieldErrors?: Record<string, string>;
};

export const initialSettingsActionState: SettingsActionState = { status: "idle" };

export const ACCOUNT_MESSAGES = {
  wrongPassword: "That password is incorrect.",
  rateLimited: "Too many attempts. Wait a few minutes and try again.",
  signedOut: "Your session has ended. Sign in again to continue.",
  unavailable: "Vault couldn't reach the server. Try again in a moment.",
  passwordUpdated: "Account password changed. Every session was signed out, including this one.",
  revocationFailed:
    "Your password was changed, but Vault couldn't sign out your sessions. Other devices may still be signed in. Try again to sign out everywhere.",
  storageCleanupFailed: "Your files couldn't be removed, so your account was kept. Try again in a moment.",
  deleteFailed: "Your account couldn't be deleted. Try again in a moment.",
} as const;
