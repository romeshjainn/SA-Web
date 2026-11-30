import "server-only";
import { headers } from "next/headers";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { Database, SecurityEventKind } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createLogger } from "@/lib/security/logger";
import { requestContextFrom } from "@/lib/auth/request-context";
import { classifyUserCheck, sessionIdFromAccessToken, type AuthCheck } from "@/lib/auth/session-check";

const log = createLogger("auth.session");

export type LiveUser = { user: User; sessionId: string | null };

export async function getLiveUser(supabase: SupabaseClient<Database>): Promise<{ check: AuthCheck; live: LiveUser | null }> {
  const { data, error } = await supabase.auth.getUser();
  const check = classifyUserCheck(data.user, error);
  if (check !== "valid" || !data.user) return { check, live: null };
  const { data: sessionData } = await supabase.auth.getSession();
  return { check, live: { user: data.user, sessionId: sessionIdFromAccessToken(sessionData.session?.access_token) } };
}

export async function recordSecurityEvent(input: { userId: string; kind: SecurityEventKind; sessionId?: string | null }): Promise<boolean> {
  try {
    const context = requestContextFrom(await headers());
    const { error } = await createAdminClient()
      .from("security_events")
      .insert({
        user_id: input.userId,
        kind: input.kind,
        device: context.device,
        approx_location: context.approxLocation,
        session_id: input.sessionId ?? null,
      });
    if (error) {
      log.warn("security event not recorded", { kind: input.kind, code: error.code ?? "unknown" });
      return false;
    }
    return true;
  } catch {
    log.warn("security event not recorded", { kind: input.kind });
    return false;
  }
}

export type RevokeOutcome = "ok" | "failed";

export async function revokeAllSessions(supabase: SupabaseClient<Database>): Promise<RevokeOutcome> {
  const { error } = await supabase.rpc("revoke_all_my_sessions", {});
  if (!error) return "ok";
  log.warn("revoke_all_my_sessions failed, falling back to global sign-out", { code: error.code ?? "unknown" });
  const fallback = await supabase.auth.signOut({ scope: "global" });
  if (!fallback.error) return "ok";
  log.warn("global sign-out failed", { code: fallback.error.code ?? "unknown" });
  return "failed";
}

export async function clearLocalSession(supabase: SupabaseClient<Database>): Promise<void> {
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
}
