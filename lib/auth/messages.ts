import { sanitizeNext } from "@/lib/auth/redirect";

export const AUTH_MESSAGES = {
  invalidCredentials: "Email or password is incorrect.",
  emailNotConfirmed: "Verify your email first. Open the link we sent you, then sign in.",
  rateLimited: "Too many attempts. Wait a minute and try again.",
  signupsClosed: "This Vault isn't accepting new accounts. Sign in with the owner account instead.",
  weakPassword: "Choose a stronger password that isn't commonly used.",
  samePassword: "Choose a password you haven't used for this account before.",
  resetSessionMissing: "This reset link has expired. Request a new one to continue.",
  generic: "Something went wrong. Try again in a moment.",
  unavailable: "Vault can't reach the server right now. Check your connection and try again.",
  revocationFailed:
    "Your password was changed, but Vault couldn't sign out your sessions. Other devices may still be signed in. Try again to sign out everywhere.",
  sessionEnded: "Your session has ended. Sign in again to continue.",
} as const;

export type AuthNoticeCode = "signed-out" | "link-invalid" | "password-updated" | "session-ended" | "signed-out-everywhere";

export type AuthNotice = { tone: "success" | "error"; message: string };

const NOTICES: Record<AuthNoticeCode, AuthNotice> = {
  "signed-out": { tone: "success", message: "You've signed out. Your vault is locked on this device." },
  "link-invalid": { tone: "error", message: "That link is invalid or has expired. Request a new one to continue." },
  "password-updated": {
    tone: "success",
    message: "Password changed — sign in again. Every session, including this one, was signed out.",
  },
  "session-ended": {
    tone: "error",
    message: "Session ended. You were signed out, possibly from another device, and your vault was locked. Sign in again to continue.",
  },
  "signed-out-everywhere": { tone: "success", message: "You've signed out everywhere. Every device needs to sign in again." },
};

export type AuthNoticeParams = {
  signedOut?: string | null;
  error?: string | null;
  reset?: string | null;
  session?: string | null;
};

export function authNoticeFor(params: AuthNoticeParams): AuthNotice | null {
  if (params.error === "link") return NOTICES["link-invalid"];
  if (params.reset === "1") return NOTICES["password-updated"];
  if (params.session === "ended") return NOTICES["session-ended"];
  if (params.signedOut === "all") return NOTICES["signed-out-everywhere"];
  if (params.signedOut === "1") return NOTICES["signed-out"];
  return null;
}

export const LOGIN_PATHS = {
  passwordChanged: "/login?reset=1",
  sessionEnded: "/login?session=ended",
  signedOutEverywhere: "/login?signedOut=all",
} as const;

export function sessionEndedPath(next: string | null | undefined): string {
  const safe = sanitizeNext(next, "/");
  return safe === "/" ? LOGIN_PATHS.sessionEnded : `${LOGIN_PATHS.sessionEnded}&next=${encodeURIComponent(safe)}`;
}

type AuthErrorLike = { code?: string | null; status?: number | null; name?: string | null } | null | undefined;

export type AuthFlow = "sign-in" | "sign-up" | "reset-request" | "update-password";

export function authErrorMessage(flow: AuthFlow, error: AuthErrorLike): string {
  const code = error?.code ?? undefined;
  const status = error?.status ?? undefined;

  if (status === 429 || code === "over_request_rate_limit" || code === "over_email_send_rate_limit") return AUTH_MESSAGES.rateLimited;
  if (error?.name === "AuthRetryableFetchError" || status === 0 || (status !== undefined && status >= 500)) return AUTH_MESSAGES.unavailable;

  switch (flow) {
    case "sign-in":
      return code === "email_not_confirmed" ? AUTH_MESSAGES.emailNotConfirmed : AUTH_MESSAGES.invalidCredentials;
    case "sign-up":
      if (code === "signup_disabled") return AUTH_MESSAGES.signupsClosed;
      return code === "weak_password" ? AUTH_MESSAGES.weakPassword : AUTH_MESSAGES.generic;
    case "update-password":
      if (code === "weak_password") return AUTH_MESSAGES.weakPassword;
      if (code === "same_password") return AUTH_MESSAGES.samePassword;
      if (code === "session_not_found" || code === "session_expired" || status === 401 || status === 403) return AUTH_MESSAGES.resetSessionMissing;
      return AUTH_MESSAGES.generic;
    case "reset-request":
      return AUTH_MESSAGES.generic;
  }
}
