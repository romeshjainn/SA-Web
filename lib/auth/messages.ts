import { sanitizeNext } from "@/lib/auth/redirect";

export const AUTH_MESSAGES = {
  wrongPassword: "That password is incorrect.",
  rateLimited: "Too many attempts. Wait a few minutes and try again.",
  weakPassword: "Choose a stronger password that isn't commonly used.",
  alreadySet: "A password has already been set. Go back and sign in with it.",
  notConfigured: "Sign-in isn't set up on this server yet.",
  misconfigured: "Vault has a setup problem, so you can't sign in right now. Try again later.",
  signInReset:
    "Sign-in was reset on this server. If you reset it, enter the temporary password from your server settings. Don't enter your vault password.",
  unavailable: "Vault can't reach the server right now. Check your connection and try again.",
} as const;

export type AuthNoticeCode = "signed-out" | "password-updated" | "session-ended" | "signed-out-everywhere";

export type AuthNotice = { tone: "success" | "error" | "info"; message: string };

const NOTICES: Record<AuthNoticeCode, AuthNotice> = {
  "signed-out": { tone: "success", message: "You've signed out. Your vault is locked on this device." },
  "password-updated": {
    tone: "success",
    message: "Password changed — sign in again. Every session, including this one, was signed out.",
  },
  "session-ended": {
    tone: "info",
    message: "Session ended. You were signed out, possibly from another device, and your vault was locked. Sign in again to continue.",
  },
  "signed-out-everywhere": { tone: "success", message: "You've signed out everywhere. Every device needs to sign in again." },
};

export type AuthNoticeParams = {
  signedOut?: string | null;
  reset?: string | null;
  session?: string | null;
};

export function authNoticeFor(params: AuthNoticeParams): AuthNotice | null {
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

type AuthErrorLike = { code?: string | null; status?: number | null };

export function classifyPasswordError(error: AuthErrorLike): "wrong" | "rate_limited" | "misconfigured" | "unavailable" {
  if (error.status === 429 || error.code === "over_request_rate_limit") return "rate_limited";
  if (error.code === "invalid_credentials" || (error.status === 400 && !error.code)) return "wrong";
  if (error.status && error.status >= 400 && error.status < 500 && error.status !== 408) return "misconfigured";
  return "unavailable";
}
