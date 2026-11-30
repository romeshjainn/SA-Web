import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, MySession } from "@/lib/supabase/database.types";
import { isSessionRevokedError } from "@/lib/auth/session-check";
import type { SecurityEventRow } from "@/lib/auth/sessions";

export type SessionsClient = Pick<SupabaseClient<Database>, "rpc" | "from">;

export class SessionsError extends Error {
  readonly code: "revoked" | "failed";

  constructor(code: SessionsError["code"]) {
    super(code === "revoked" ? "Session ended" : "Sessions request failed");
    this.name = "SessionsError";
    this.code = code;
  }
}

type PostgrestErrorLike = { code?: string | null; message?: string | null } | null;

function fail(error: PostgrestErrorLike): never {
  throw new SessionsError(isSessionRevokedError(error) ? "revoked" : "failed");
}

export const SECURITY_EVENT_LIMIT = 20;

export async function listSessions(client: SessionsClient): Promise<MySession[]> {
  const { data, error } = await client.rpc("list_my_sessions", {});
  if (error) fail(error);
  return (data ?? []) as MySession[];
}

export async function listSecurityEvents(client: SessionsClient, limit = SECURITY_EVENT_LIMIT): Promise<SecurityEventRow[]> {
  const { data, error } = await client
    .from("security_events")
    .select("id,kind,at,device,approx_location,session_id")
    .order("at", { ascending: false })
    .limit(limit);
  if (error) fail(error);
  return data ?? [];
}

async function markDevicesRevoked(client: SessionsClient, filter: { sessionId: string } | { exceptSessionId: string | null }) {
  let query = client.from("devices").update({ revoked_at: new Date().toISOString() }).is("revoked_at", null);
  if ("sessionId" in filter) {
    query = query.eq("session_id", filter.sessionId);
  } else if (filter.exceptSessionId) {
    query = query.not("session_id", "is", null).neq("session_id", filter.exceptSessionId);
  } else {
    query = query.not("session_id", "is", null);
  }
  await query;
}

export async function revokeSession(client: SessionsClient, sessionId: string): Promise<boolean> {
  const { data, error } = await client.rpc("revoke_my_session", { p_session_id: sessionId });
  if (error) fail(error);
  if (data === true) await markDevicesRevoked(client, { sessionId }).catch(() => undefined);
  return data === true;
}

export async function revokeOtherSessions(client: SessionsClient, currentSessionId: string | null): Promise<number> {
  const { data, error } = await client.rpc("revoke_my_other_sessions", {});
  if (error) fail(error);
  await markDevicesRevoked(client, { exceptSessionId: currentSessionId }).catch(() => undefined);
  return Number(data ?? 0);
}

export async function revokeAllSessions(client: SessionsClient, currentSessionId: string | null): Promise<number> {
  await markDevicesRevoked(client, { exceptSessionId: currentSessionId }).catch(() => undefined);
  const { data, error } = await client.rpc("revoke_all_my_sessions", {});
  if (error) fail(error);
  return Number(data ?? 0);
}

export async function recordDeviceRemoved(client: SessionsClient, device: string): Promise<void> {
  await client.rpc("record_security_event", { p_kind: "device_removed", p_device: device.slice(0, 64) });
}
