import { z } from "zod";
import { currentPassword, newPassword } from "@/lib/auth/schemas";

export const DELETE_CONFIRMATION = "DELETE";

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
  fieldErrors?: Record<string, string>;
};

export const initialSettingsActionState: SettingsActionState = { status: "idle" };

export const ACCOUNT_MESSAGES = {
  wrongPassword: "That password is incorrect.",
  rateLimited: "Too many attempts. Wait a few minutes and try again.",
  signedOut: "Your session has ended. Sign in again to continue.",
  unavailable: "Vault couldn't reach the server. Try again in a moment.",
  passwordUpdated: "Account password changed. Every session was signed out, including this one.",
  storageCleanupFailed: "Your files couldn't be removed, so your account was kept. Try again in a moment.",
  deleteFailed: "Your account couldn't be deleted. Try again in a moment.",
} as const;
