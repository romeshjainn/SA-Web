import "server-only";
import { createHash, randomBytes } from "node:crypto";
import type { z } from "zod";
import type { Db, DbExecutor } from "@/core/data/server";
import { AppError } from "@/core/errors";
import { logger } from "@/core/logging";
import { isUuid } from "@/core/validation";
import { asBuffer, fromB64url, toB64url } from "./bytes";
import { buildClearedSessionCookie, buildSessionCookie, newSessionToken } from "./cookies";
import { getAuthDb } from "./db";
import { invalidCredentials, reauthFailed, recoveryFailed, sessionExpired } from "./errors";
import { getPepper, pepperHmac } from "./pepper";
import { enforceRateLimits } from "./rate-limit";
import { clientIp } from "./request-guard";
import {
  canonicalEnvelope,
  canonicalKdf,
  envelopeSchema,
  KDF_DEFAULT,
  kdfSchema,
  type Envelope,
  type Kdf,
  type loginBody,
  type passwordBody,
  type preloginBody,
  type reauthBody,
  type recoverFinishBody,
  type recoverStartBody,
  type signupBody,
} from "./schemas";
import { requireReauth, requireSession } from "./session";
import { sessionLabelFromUserAgent } from "./user-agent";
import { checkVerifier, createVerifier } from "./verifier";

/**
 * Auth services behind /api/auth/* and /api/vault/keys (AUTH_DESIGN §2). The server only ever
 * handles authKey / recoveryAuthKey (client-derived, login-only) and opaque wrapped envelopes;
 * it never receives the master password, MRK, VK or RK.
 *
 * Pre-session work goes through the SECURITY DEFINER functions (db.withAnonymous); everything
 * after a session is resolved runs in db.withUser (RLS). Rate limits run before any scrypt.
 */
export interface AuthResult {
  status?: number;
  body?: unknown;
  cookies?: string[];
}

const log = logger.child({ module: "auth" });

function key(value: string): Buffer {
  const b = fromB64url(value);
  if (!b || b.length !== 32) throw new AppError("validation");
  return b;
}

function parseStoredKdf(v: unknown): Kdf {
  const r = kdfSchema.safeParse(v);
  if (!r.success) throw new AppError("internal");
  return canonicalKdf(r.data);
}

function parseStoredEnvelope(v: unknown): Envelope {
  const r = envelopeSchema.safeParse(v);
  if (!r.success) throw new AppError("internal");
  return canonicalEnvelope(r.data);
}

const verifierOf = (hash: Uint8Array, salt: Uint8Array) => ({ hash: asBuffer(hash), salt: asBuffer(salt) });

/** Deterministic fake KDF for unknown emails: same shape and default params as a real account. */
export function fakeKdf(pepper: Buffer, email: string): Kdf {
  const salt = pepperHmac(pepper, `prelogin|${email}`).subarray(0, 16);
  return { alg: "argon2id", v: 19, m: KDF_DEFAULT.m, t: KDF_DEFAULT.t, p: KDF_DEFAULT.p, salt: toB64url(salt) };
}

/** Creates a session inside `tx`; returns the Set-Cookie value, or undefined if the user is gone. */
async function insertSession(tx: DbExecutor, userId: string, label: string): Promise<string | undefined> {
  const { token, hash } = newSessionToken();
  const { rows } = await tx.query<{ session_id: string }>(
    "select session_id from public.auth_create_session($1, $2, $3)",
    [userId, hash, label],
  );
  return rows[0] ? buildSessionCookie(token) : undefined;
}

async function preSession(request: Request): Promise<{ db: Db; pepper: Buffer; ip: string; label: string }> {
  const db = await getAuthDb();
  return {
    db,
    pepper: await getPepper(db),
    ip: clientIp(request),
    label: sessionLabelFromUserAgent(request.headers.get("user-agent")),
  };
}

const sha256 = (b: Uint8Array) => createHash("sha256").update(b).digest();

// ---------------------------------------------------------------------------- pre-session

export async function prelogin(request: Request, body: z.output<typeof preloginBody>): Promise<AuthResult> {
  const { db, pepper, ip } = await preSession(request);
  await enforceRateLimits(db, pepper, [{ rule: "prelogin_ip", subject: ip }]);
  // Both paths do the same work: one HMAC + one DB call.
  const fake = fakeKdf(pepper, body.email);
  const { rows } = await db.withAnonymous((tx) =>
    tx.query<{ kdf: unknown }>("select public.auth_prelogin_material($1) as kdf", [body.email]),
  );
  const stored = rows[0]?.kdf;
  return { body: { kdf: stored ? parseStoredKdf(stored) : fake } };
}

export async function signup(request: Request, body: z.output<typeof signupBody>): Promise<AuthResult> {
  const { db, pepper, ip, label } = await preSession(request);
  await enforceRateLimits(db, pepper, [{ rule: "signup_ip", subject: ip }]);
  const auth = await createVerifier(key(body.authKey));
  const recovery = await createVerifier(key(body.recoveryAuthKey));
  const cookie = await db.withAnonymous(async (tx) => {
    const { rows } = await tx.query<{ created: boolean }>(
      "select public.auth_signup($1, $2, $3::jsonb, $4, $5, $6, $7, $8::jsonb, $9::jsonb) as created",
      [
        body.userId,
        body.email,
        JSON.stringify(canonicalKdf(body.kdf)),
        auth.hash,
        auth.salt,
        recovery.hash,
        recovery.salt,
        JSON.stringify(canonicalEnvelope(body.wrapMP)),
        JSON.stringify(canonicalEnvelope(body.wrapRK)),
      ],
    );
    // Residual (THREAT_MODEL G-03): 409 reveals that the email (or id) is taken; rate-limited.
    if (rows[0]?.created !== true) throw new AppError("conflict", "An account could not be created with these details.");
    const c = await insertSession(tx, body.userId, label);
    if (!c) throw new AppError("internal");
    return c;
  });
  log.info("auth.signup", { userId: body.userId });
  return { status: 201, body: { userId: body.userId }, cookies: [cookie] };
}

interface LoginMaterial {
  user_id: string;
  auth_hash: Uint8Array;
  auth_salt: Uint8Array;
  kdf: unknown;
  wrap_mp: unknown;
  key_version: number;
}

export async function login(request: Request, body: z.output<typeof loginBody>): Promise<AuthResult> {
  const { db, pepper, ip, label } = await preSession(request);
  await enforceRateLimits(db, pepper, [
    { rule: "login_email", subject: body.email },
    { rule: "login_ip", subject: ip },
  ]);
  const { rows } = await db.withAnonymous((tx) =>
    tx.query<LoginMaterial>("select * from public.auth_login_material($1)", [body.email]),
  );
  const m = rows[0];
  // Unknown email: scrypt still runs (dummy verifier) so timing matches a wrong key.
  const ok = await checkVerifier(key(body.authKey), m ? verifierOf(m.auth_hash, m.auth_salt) : undefined);
  if (!ok || !m) {
    log.info("auth.login_failed", {});
    throw invalidCredentials();
  }
  const kdf = parseStoredKdf(m.kdf);
  const wrapMP = parseStoredEnvelope(m.wrap_mp);
  const cookie = await db.withAnonymous((tx) => insertSession(tx, m.user_id, label));
  if (!cookie) throw invalidCredentials();
  log.info("auth.login", { userId: m.user_id });
  return { body: { userId: m.user_id, kdf, wrapMP, keyVersion: m.key_version }, cookies: [cookie] };
}

interface RecoveryMaterial {
  user_id: string;
  recovery_hash: Uint8Array;
  recovery_salt: Uint8Array;
  wrap_rk: unknown;
  key_version: number;
}

export async function recoverStart(request: Request, body: z.output<typeof recoverStartBody>): Promise<AuthResult> {
  const { db, pepper, ip } = await preSession(request);
  await enforceRateLimits(db, pepper, [
    { rule: "recover_email", subject: body.email },
    { rule: "recover_ip", subject: ip },
  ]);
  const { rows } = await db.withAnonymous((tx) =>
    tx.query<RecoveryMaterial>("select * from public.auth_recovery_material($1)", [body.email]),
  );
  const m = rows[0];
  const ok = await checkVerifier(
    key(body.recoveryAuthKey),
    m ? verifierOf(m.recovery_hash, m.recovery_salt) : undefined,
  );
  if (!ok || !m) {
    log.info("auth.recovery_failed", {});
    throw recoveryFailed();
  }
  const wrapRK = parseStoredEnvelope(m.wrap_rk);
  const raw = randomBytes(32);
  const issued = await db.withAnonymous((tx) =>
    tx.query<{ expires: Date | null }>("select public.auth_recovery_issue($1, $2) as expires", [m.user_id, sha256(raw)]),
  );
  if (!issued.rows[0]?.expires) throw recoveryFailed();
  log.info("auth.recovery_started", { userId: m.user_id });
  return { body: { recoveryToken: toB64url(raw), userId: m.user_id, wrapRK, keyVersion: m.key_version } };
}

export async function recoverFinish(request: Request, body: z.output<typeof recoverFinishBody>): Promise<AuthResult> {
  const { db, pepper, ip, label } = await preSession(request);
  await enforceRateLimits(db, pepper, [{ rule: "recover_finish_ip", subject: ip }]);
  const tokenHash = sha256(key(body.recoveryToken));
  const auth = await createVerifier(key(body.newAuthKey));
  const recovery = await createVerifier(key(body.newRecoveryAuthKey));
  const session = newSessionToken();
  const { rows } = await db.withAnonymous((tx) =>
    tx.query<{ user_id: string }>(
      "select user_id from public.auth_recovery_finish($1, $2::jsonb, $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10)",
      [
        tokenHash,
        JSON.stringify(canonicalKdf(body.newKdf)),
        auth.hash,
        auth.salt,
        recovery.hash,
        recovery.salt,
        JSON.stringify(canonicalEnvelope(body.newWrapMP)),
        JSON.stringify(canonicalEnvelope(body.newWrapRK)),
        session.hash,
        label,
      ],
    ),
  );
  const userId = rows[0]?.user_id;
  if (!userId) {
    log.info("auth.recovery_failed", {});
    throw recoveryFailed();
  }
  log.info("auth.recovery_finished", { userId });
  return { body: { userId }, cookies: [buildSessionCookie(session.token)] };
}

// ---------------------------------------------------------------------------- session-bound

export async function logout(request: Request): Promise<AuthResult> {
  const db = await getAuthDb();
  try {
    const s = await requireSession(request, db);
    await db.withUser(s.userId, (tx) =>
      tx.query("update public.sessions set revoked_at = now() where id = $1 and revoked_at is null", [s.sessionId]),
    );
    log.info("auth.logout", { userId: s.userId });
  } catch (err) {
    // Logging out without a valid session is not an error: the cookie is cleared anyway.
    if (!(err instanceof AppError) || (err.code !== "unauthorized" && err.code !== "session_expired")) throw err;
  }
  return { status: 204, cookies: [buildClearedSessionCookie()] };
}

export async function currentSession(request: Request): Promise<AuthResult> {
  const s = await requireSession(request);
  return {
    body: {
      userId: s.userId,
      email: s.email,
      expiresAt: s.expiresAt.toISOString(),
      reauthValidUntil: s.reauthFresh && s.reauthValidUntil ? s.reauthValidUntil.toISOString() : null,
    },
  };
}

export async function vaultKeys(request: Request): Promise<AuthResult> {
  const db = await getAuthDb();
  const s = await requireSession(request, db);
  const { rows } = await db.withUser(s.userId, (tx) =>
    tx.query<{ kdf: unknown; wrap_mp: unknown; key_version: number }>(
      "select kdf, wrap_mp, key_version from public.users where id = $1",
      [s.userId],
    ),
  );
  const r = rows[0];
  if (!r) throw sessionExpired();
  return { body: { kdf: parseStoredKdf(r.kdf), wrapMP: parseStoredEnvelope(r.wrap_mp), keyVersion: r.key_version } };
}

export async function reauth(request: Request, body: z.output<typeof reauthBody>): Promise<AuthResult> {
  const db = await getAuthDb();
  const s = await requireSession(request, db);
  const pepper = await getPepper(db);
  await enforceRateLimits(db, pepper, [{ rule: "reauth_user", subject: s.userId }]);
  const { rows } = await db.withUser(s.userId, (tx) =>
    tx.query<{ auth_hash: Uint8Array; auth_salt: Uint8Array }>(
      "select auth_hash, auth_salt from public.users where id = $1",
      [s.userId],
    ),
  );
  const r = rows[0];
  const ok = await checkVerifier(key(body.authKey), r ? verifierOf(r.auth_hash, r.auth_salt) : undefined);
  if (!ok) {
    log.info("auth.reauth_failed", { userId: s.userId });
    throw reauthFailed();
  }
  const updated = await db.withUser(s.userId, (tx) =>
    tx.query<{ valid_until: Date }>(
      `update public.sessions set reauth_at = now() where id = $1 and revoked_at is null
       returning reauth_at + interval '5 minutes' as valid_until`,
      [s.sessionId],
    ),
  );
  const validUntil = updated.rows[0]?.valid_until;
  if (!validUntil) throw sessionExpired();
  return { body: { reauthValidUntil: new Date(validUntil).toISOString() } };
}

export async function changePassword(request: Request, body: z.output<typeof passwordBody>): Promise<AuthResult> {
  const db = await getAuthDb();
  const s = await requireReauth(request, db);
  const auth = await createVerifier(key(body.newAuthKey));
  const revoked = await db.withUser(s.userId, async (tx) => {
    const u = await tx.query(
      "update public.users set kdf = $2::jsonb, auth_hash = $3, auth_salt = $4, wrap_mp = $5::jsonb where id = $1",
      [
        s.userId,
        JSON.stringify(canonicalKdf(body.newKdf)),
        auth.hash,
        auth.salt,
        JSON.stringify(canonicalEnvelope(body.newWrapMP)),
      ],
    );
    if (u.rowCount !== 1) throw sessionExpired();
    const r = await tx.query(
      "update public.sessions set revoked_at = now() where user_id = $1 and id <> $2 and revoked_at is null",
      [s.userId, s.sessionId],
    );
    return r.rowCount;
  });
  log.info("auth.password_changed", { userId: s.userId, revokedCount: revoked });
  return { body: { revokedSessions: revoked } };
}

export async function listSessions(request: Request): Promise<AuthResult> {
  const db = await getAuthDb();
  const s = await requireSession(request, db);
  const { rows } = await db.withUser(s.userId, (tx) =>
    tx.query<{ id: string; label: string; created_at: Date; last_seen_at: Date; expires_at: Date }>(
      `select id, label, created_at, last_seen_at,
              least(expires_at, last_seen_at + interval '12 hours') as expires_at
         from public.sessions
        where revoked_at is null and expires_at > now() and last_seen_at > now() - interval '12 hours'
        order by last_seen_at desc, created_at desc`,
    ),
  );
  return {
    body: {
      sessions: rows.map((r) => ({
        id: r.id,
        label: r.label,
        createdAt: new Date(r.created_at).toISOString(),
        lastSeenAt: new Date(r.last_seen_at).toISOString(),
        expiresAt: new Date(r.expires_at).toISOString(),
        current: r.id === s.sessionId,
      })),
    },
  };
}

export async function revokeSession(request: Request, id: string): Promise<AuthResult> {
  const db = await getAuthDb();
  const s = await requireSession(request, db);
  if (!isUuid(id)) throw new AppError("not_found");
  const target = id.toLowerCase();
  // RLS: another user's session id matches no row → 404, indistinguishable from an unknown id.
  const { rowCount } = await db.withUser(s.userId, (tx) =>
    tx.query("update public.sessions set revoked_at = now() where id = $1 and revoked_at is null", [target]),
  );
  if (rowCount !== 1) throw new AppError("not_found");
  log.info("auth.session_revoked", { userId: s.userId });
  return { status: 204, ...(target === s.sessionId ? { cookies: [buildClearedSessionCookie()] } : {}) };
}

export async function revokeOtherSessions(request: Request): Promise<AuthResult> {
  const db = await getAuthDb();
  const s = await requireReauth(request, db);
  const { rowCount } = await db.withUser(s.userId, (tx) =>
    tx.query("update public.sessions set revoked_at = now() where user_id = $1 and id <> $2 and revoked_at is null", [
      s.userId,
      s.sessionId,
    ]),
  );
  log.info("auth.sessions_revoked", { userId: s.userId, revokedCount: rowCount });
  return { body: { revokedSessions: rowCount } };
}

export async function deleteAccount(request: Request): Promise<AuthResult> {
  const db = await getAuthDb();
  const s = await requireReauth(request, db);
  // Sessions and recovery tokens cascade; later phases' user data must reference users(id) on delete cascade.
  const { rowCount } = await db.withUser(s.userId, (tx) => tx.query("delete from public.users where id = $1", [s.userId]));
  if (rowCount !== 1) throw sessionExpired();
  log.info("auth.account_deleted", { userId: s.userId });
  return { status: 204, cookies: [buildClearedSessionCookie()] };
}
