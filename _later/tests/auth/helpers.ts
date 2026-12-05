/**
 * Shared helpers for the auth Route Handler tests. Synthetic data only: keys are random bytes,
 * envelopes are random (the server never decrypts them). Requests target http://localhost:3000.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { setDbForTesting } from "@/core/auth/server";
import type { Db } from "@/core/data/server";
import * as preloginRoute from "@/app/api/auth/prelogin/route";
import * as signupRoute from "@/app/api/auth/signup/route";
import * as loginRoute from "@/app/api/auth/login/route";
import * as logoutRoute from "@/app/api/auth/logout/route";
import * as sessionRoute from "@/app/api/auth/session/route";
import * as sessionsRoute from "@/app/api/auth/sessions/route";
import * as sessionIdRoute from "@/app/api/auth/sessions/[id]/route";
import * as revokeOthersRoute from "@/app/api/auth/sessions/revoke-others/route";
import * as reauthRoute from "@/app/api/auth/reauth/route";
import * as passwordRoute from "@/app/api/auth/password/route";
import * as recoverStartRoute from "@/app/api/auth/recover/start/route";
import * as recoverFinishRoute from "@/app/api/auth/recover/finish/route";
import * as accountRoute from "@/app/api/auth/account/route";
import * as keysRoute from "@/app/api/vault/keys/route";

export const ORIGIN = "http://localhost:3000";
export const CANARY = "CANARY-SECRET-7f3a";

export const routes = {
  prelogin: preloginRoute,
  signup: signupRoute,
  login: loginRoute,
  logout: logoutRoute,
  session: sessionRoute,
  sessions: sessionsRoute,
  sessionId: sessionIdRoute,
  revokeOthers: revokeOthersRoute,
  reauth: reauthRoute,
  password: passwordRoute,
  recoverStart: recoverStartRoute,
  recoverFinish: recoverFinishRoute,
  account: accountRoute,
  keys: keysRoute,
};

let ipCounter = 1;
/** A fresh client IP (tests set PV_TRUST_PROXY=1) so per-IP limits do not leak across tests. */
export function freshIp(): string {
  ipCounter++;
  return `10.${(ipCounter >> 16) & 255}.${(ipCounter >> 8) & 255}.${ipCounter & 255}`;
}

export interface ReqOptions {
  method?: string;
  body?: unknown;
  cookie?: string;
  ip?: string;
  /** Header overrides; `null` removes a default header. */
  headers?: Record<string, string | null>;
}

export function req(path: string, opts: ReqOptions = {}): Request {
  const method = opts.method ?? (opts.body === undefined ? "GET" : "POST");
  const h: Record<string, string | null> = {
    "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
    "x-forwarded-for": opts.ip ?? freshIp(),
    ...(method !== "GET"
      ? { origin: ORIGIN, "sec-fetch-site": "same-origin", "x-pv-csrf": "1", "content-type": "application/json" }
      : {}),
    ...(opts.cookie ? { cookie: opts.cookie } : {}),
    ...opts.headers,
  };
  const headers = new Headers();
  for (const [k, v] of Object.entries(h)) if (v !== null) headers.set(k, v);
  return new Request(`${ORIGIN}${path}`, {
    method,
    headers,
    ...(opts.body !== undefined ? { body: typeof opts.body === "string" ? opts.body : JSON.stringify(opts.body) } : {}),
  });
}

export const b64 = (n: number) => randomBytes(n).toString("base64url");
export const envelope = () => ({ v: 1, alg: "A256GCM", iv: b64(12), ct: b64(48) });
export const kdf = (over: Record<string, unknown> = {}) => ({ alg: "argon2id", v: 19, m: 65536, t: 3, p: 1, salt: b64(16), ...over });

export interface Account {
  userId: string;
  email: string;
  kdf: ReturnType<typeof kdf>;
  authKey: string;
  recoveryAuthKey: string;
  wrapMP: ReturnType<typeof envelope>;
  wrapRK: ReturnType<typeof envelope>;
}

let emailCounter = 0;
export function newAccount(prefix = "user"): Account {
  emailCounter++;
  return {
    userId: randomUUID(),
    email: `${prefix}${emailCounter}.${randomBytes(3).toString("hex")}@example.test`,
    kdf: kdf(),
    authKey: b64(32),
    recoveryAuthKey: b64(32),
    wrapMP: envelope(),
    wrapRK: envelope(),
  };
}

/** `name=value` of the session cookie set by a response (or undefined). */
export function sessionCookie(res: Response): string | undefined {
  const c = res.headers.getSetCookie().find((s) => /^(?:__Host-)?pv_session=/.test(s));
  return c?.split(";")[0];
}

export async function json<T = Record<string, unknown>>(res: Response): Promise<T> {
  return (await res.json()) as T;
}

export async function signupAccount(a: Account = newAccount()): Promise<{ account: Account; cookie: string }> {
  const res = await routes.signup.POST(req("/api/auth/signup", { body: a }));
  if (res.status !== 201) throw new Error(`signup failed: ${res.status}`);
  const cookie = sessionCookie(res);
  if (!cookie) throw new Error("no cookie");
  return { account: a, cookie };
}

export async function reauthenticate(cookie: string, authKey: string): Promise<Response> {
  return routes.reauth.POST(req("/api/auth/reauth", { cookie, body: { authKey } }));
}

export function useDb(db: Db): void {
  setDbForTesting(db);
}
