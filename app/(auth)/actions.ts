"use server";

import { redirect } from "next/navigation";
import { sanitizeNext } from "@/lib/auth/redirect";
import { AUTH_MESSAGES, authErrorMessage } from "@/lib/auth/messages";
import {
  fieldErrorsOf,
  forgotPasswordSchema,
  formDataToObject,
  loginSchema,
  resetPasswordSchema,
  signUpSchema,
} from "@/lib/auth/schemas";
import type { AuthFormState, SessionEndState } from "@/lib/auth/form-state";
import { clearLocalSession, getLiveUser, recordSecurityEvent, revokeAllSessions } from "@/lib/auth/server-session";
import { sessionIdFromAccessToken } from "@/lib/auth/session-check";
import { getPublicEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { isFreshRecoverySession } from "./_lib/auth-guard";
import { authRateLimit, rememberSignInDevice } from "./_lib/auth-guard.server";

const ENUMERATION_SAFE_SIGNUP_CODES = new Set(["user_already_exists", "email_exists"]);

function rateLimitMessage(outcome: "limited" | "unavailable") {
  return outcome === "limited" ? AUTH_MESSAGES.rateLimited : AUTH_MESSAGES.unavailable;
}

function callbackUrl(next: string) {
  return `${getPublicEnv().siteUrl}/auth/callback?next=${encodeURIComponent(next)}`;
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse(formDataToObject(formData, ["email", "password", "next"]));
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")).trim() : "";
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: { email } };

  const limit = await authRateLimit("sign-in", parsed.data.email);
  if (limit !== "ok") return { status: "error", message: rateLimitMessage(limit), values: { email } };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: parsed.data.email, password: parsed.data.password });
  if (error) return { status: "error", message: authErrorMessage("sign-in", error), values: { email } };
  await rememberSignInDevice(parsed.data.email);
  if (data.user) {
    await recordSecurityEvent({ userId: data.user.id, kind: "signed_in", sessionId: sessionIdFromAccessToken(data.session?.access_token) });
  }

  redirect(sanitizeNext(parsed.data.next, "/"));
}

export async function signUp(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = signUpSchema.safeParse(formDataToObject(formData, ["email", "password", "confirmPassword", "next"]));
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")).trim() : "";
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: { email } };

  const limit = await authRateLimit("sign-up", parsed.data.email);
  if (limit !== "ok") return { status: "error", message: rateLimitMessage(limit), values: { email } };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: { emailRedirectTo: callbackUrl(sanitizeNext(parsed.data.next, "/")) },
  });

  if (error && !ENUMERATION_SAFE_SIGNUP_CODES.has(error.code ?? "")) {
    return { status: "error", message: authErrorMessage("sign-up", error), values: { email } };
  }
  return { status: "success", values: { email: parsed.data.email } };
}

export async function requestPasswordReset(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = forgotPasswordSchema.safeParse(formDataToObject(formData, ["email"]));
  const email = typeof formData.get("email") === "string" ? String(formData.get("email")).trim() : "";
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error), values: { email } };

  const limit = await authRateLimit("reset-request", parsed.data.email);
  if (limit !== "ok") return { status: "error", message: rateLimitMessage(limit), values: { email } };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, { redirectTo: callbackUrl("/reset-password") });

  if (error) {
    const message = authErrorMessage("reset-request", error);
    if (message === AUTH_MESSAGES.rateLimited || message === AUTH_MESSAGES.unavailable) {
      return { status: "error", message, values: { email } };
    }
  }
  return { status: "success", values: { email: parsed.data.email } };
}

export async function updatePassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const parsed = resetPasswordSchema.safeParse(formDataToObject(formData, ["password", "confirmPassword"]));
  if (!parsed.success) return { status: "error", fieldErrors: fieldErrorsOf(parsed.error) };

  const supabase = await createClient();
  const { check, live } = await getLiveUser(supabase);
  if (check === "unavailable") return { status: "error", message: AUTH_MESSAGES.unavailable };
  const { data: claims } = live ? await supabase.auth.getClaims() : { data: null };
  if (!live || !claims?.claims?.sub || !isFreshRecoverySession(claims.claims, Math.floor(Date.now() / 1000))) {
    return { status: "error", message: AUTH_MESSAGES.resetSessionMissing };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { status: "error", message: authErrorMessage("update-password", error) };

  await recordSecurityEvent({ userId: live.user.id, kind: "password_reset", sessionId: live.sessionId });
  if ((await revokeAllSessions(supabase)) === "failed") {
    return { status: "error", code: "revocation_failed", message: AUTH_MESSAGES.revocationFailed, userId: live.user.id };
  }
  await clearLocalSession(supabase);
  return { status: "success", userId: live.user.id };
}

export async function signOutEverywhere(): Promise<SessionEndState> {
  const supabase = await createClient();
  const { check, live } = await getLiveUser(supabase);
  if (check === "unavailable") return { status: "error", message: AUTH_MESSAGES.unavailable };
  if (!live) {
    await clearLocalSession(supabase);
    return { status: "error", message: AUTH_MESSAGES.sessionEnded, signedOut: true };
  }
  if ((await revokeAllSessions(supabase)) === "failed") return { status: "error", message: AUTH_MESSAGES.revocationFailed };
  await clearLocalSession(supabase);
  return { status: "success", userId: live.user.id };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  const { live } = await getLiveUser(supabase).catch(() => ({ live: null }));
  if (live) await recordSecurityEvent({ userId: live.user.id, kind: "signed_out", sessionId: live.sessionId });
  await clearLocalSession(supabase);
  redirect("/login?signedOut=1");
}
