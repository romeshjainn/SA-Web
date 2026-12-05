// Server-only account authentication (AUTH_DESIGN.md). Route Handlers import from here.
export { getAuthDb, setDbForTesting } from "./db";
export { AUTH_BODY_LIMIT, jsonResponse, respond, runAuthRoute } from "./http";
export { assertSameOriginMutation, clientIp } from "./request-guard";
export { requireReauth, requireSession, type ResolvedSession } from "./session";
export {
  buildClearedSessionCookie,
  buildSessionCookie,
  cookieSettingsFor,
  SESSION_ABSOLUTE_SECONDS,
  type CookieSettings,
} from "./cookies";
export { RATE_LIMITS, type RateRuleName } from "./rate-limit";
export { sessionLabelFromUserAgent } from "./user-agent";
export * as authSchemas from "./schemas";
export {
  changePassword,
  currentSession,
  deleteAccount,
  fakeKdf,
  listSessions,
  login,
  logout,
  prelogin,
  reauth,
  recoverFinish,
  recoverStart,
  revokeOtherSessions,
  revokeSession,
  signup,
  vaultKeys,
  type AuthResult,
} from "./service";
