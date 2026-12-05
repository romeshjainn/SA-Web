import "server-only";
import type { Db } from "@/core/data/server";
import { readSessionTokenHash } from "./cookies";
import { noSession, reauthRequired, sessionExpired } from "./errors";
import { getAuthDb } from "./db";

/** A resolved, valid session (AUTH_DESIGN §3). */
export interface ResolvedSession {
  sessionId: string;
  userId: string;
  email: string;
  createdAt: Date;
  lastSeenAt: Date;
  /** Effective expiry: earliest of idle (last seen + 12 h) and absolute (created + 7 d). */
  expiresAt: Date;
  reauthValidUntil: Date | null;
  reauthFresh: boolean;
}

interface ResolveRow {
  session_id: string;
  user_id: string;
  email: string;
  created_at: Date;
  last_seen_at: Date;
  expires_at: Date;
  reauth_valid_until: Date | null;
  reauth_fresh: boolean;
}

/**
 * Resolves the session cookie via `auth_resolve_session` (rejects revoked/idle/expired sessions,
 * slides last_seen_at). No cookie → `unauthorized`; unknown or dead session → `session_expired`.
 */
export async function requireSession(request: Request, db?: Db): Promise<ResolvedSession> {
  const tokenHash = readSessionTokenHash(request);
  if (!tokenHash) throw noSession();
  const conn = db ?? (await getAuthDb());
  const { rows } = await conn.withAnonymous((tx) =>
    tx.query<ResolveRow>("select * from public.auth_resolve_session($1)", [tokenHash]),
  );
  const r = rows[0];
  if (!r) throw sessionExpired();
  return {
    sessionId: r.session_id,
    userId: r.user_id,
    email: r.email,
    createdAt: new Date(r.created_at),
    lastSeenAt: new Date(r.last_seen_at),
    expiresAt: new Date(r.expires_at),
    reauthValidUntil: r.reauth_valid_until ? new Date(r.reauth_valid_until) : null,
    reauthFresh: r.reauth_fresh === true,
  };
}

/** Sensitive actions: a session whose re-authentication happened within the last 5 minutes. */
export async function requireReauth(request: Request, db?: Db): Promise<ResolvedSession> {
  const session = await requireSession(request, db);
  if (!session.reauthFresh) throw reauthRequired();
  return session;
}
