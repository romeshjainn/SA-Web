"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { createLogger } from "@/lib/security/logger";
import { clearLocalSession, getLiveUser, recordSecurityEvent, revokeAllSessions } from "@/lib/auth/server-session";
import { createSupabaseAccountAdmin } from "./_lib/account-admin";
import {
  runChangeAccountPassword,
  runDeleteAccount,
  type AccountDeps,
  type PasswordCheck,
} from "./_lib/account-actions";
import type { SettingsActionState } from "./_lib/account-schemas";

const log = createLogger("settings");

type ErrorLike = { status?: number; code?: string } | null | undefined;

async function verifyPassword(email: string, password: string): Promise<PasswordCheck> {
  const { supabaseUrl, supabaseAnonKey } = getPublicEnv();
  const probe = createSupabaseClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  try {
    const { data, error } = await probe.auth.signInWithPassword({ email, password });
    if (error) {
      const failure = error as ErrorLike;
      if (failure?.status === 429 || failure?.code === "over_request_rate_limit") return "rate_limited";
      if (failure?.code === "invalid_credentials" || failure?.status === 400) return "wrong";
      return "unavailable";
    }
    if (data.session) await probe.auth.signOut({ scope: "local" }).catch(() => undefined);
    return "ok";
  } catch {
    return "unavailable";
  }
}

async function deps(): Promise<AccountDeps> {
  const supabase = await createClient();
  let admin: ReturnType<typeof createSupabaseAccountAdmin> | null = null;

  return {
    async currentUser() {
      const { live } = await getLiveUser(supabase);
      if (!live?.user.email) return null;
      return { id: live.user.id, email: live.user.email, sessionId: live.sessionId };
    },
    verifyPassword,
    admin() {
      admin ??= createSupabaseAccountAdmin(createAdminClient());
      return admin;
    },
    async updatePassword(userId, password) {
      const { error } = await createAdminClient().auth.admin.updateUserById(userId, { password });
      if (!error) return "ok";
      const failure = error as ErrorLike;
      if (failure?.code === "weak_password" || failure?.status === 422) return "weak";
      log.warn("Account password update failed", { code: failure?.code ?? "unknown" });
      return "unavailable";
    },
    async recordEvent(kind, user) {
      await recordSecurityEvent({ userId: user.id, kind, sessionId: user.sessionId });
    },
    async revokeAllSessions() {
      return (await revokeAllSessions(supabase)) === "ok";
    },
    async signOutLocal() {
      await clearLocalSession(supabase);
    },
  };
}

export async function changeAccountPassword(_prev: SettingsActionState, formData: FormData): Promise<SettingsActionState> {
  return runChangeAccountPassword(await deps(), formData);
}

export async function deleteAccount(_prev: SettingsActionState, formData: FormData): Promise<SettingsActionState> {
  const result = await runDeleteAccount(await deps(), formData);
  if (result.status === "error" && !result.fieldErrors) log.warn("Account deletion did not complete");
  return result;
}
