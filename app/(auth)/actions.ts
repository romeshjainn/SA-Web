"use server";

import { redirect } from "next/navigation";
import { sanitizeNext } from "@/lib/auth/redirect";
import type { AuthFormState } from "@/lib/auth/form-state";
import { classifyPasswordError, LOGIN_PATHS } from "@/lib/auth/messages";
import { getVaultOwner } from "@/lib/auth/owner";
import { clearLocalSession, getLiveUser, recordSecurityEvent } from "@/lib/auth/server-session";
import { sessionIdFromAccessToken } from "@/lib/auth/session-check";
import { createLogger } from "@/lib/security/logger";
import { createAdminClient } from "@/lib/supabase/admin";
import { getInitialPassword } from "@/lib/supabase/server-env";
import { createClient } from "@/lib/supabase/server";
import { authRateLimit, rememberSignInDevice } from "./_lib/auth-guard.server";
import { runSetup, runSignIn, type OwnerLoginDeps, type OwnerLoginResult } from "./_lib/owner-login";

const log = createLogger("auth");

const ACCOUNT_EXISTS_CODES = new Set(["email_exists", "user_already_exists"]);

function deps(): OwnerLoginDeps {
  return {
    async owner() {
      try {
        return await getVaultOwner();
      } catch (error) {
        log.error("vault owner unavailable", { error });
        throw error;
      }
    },
    rateLimit: authRateLimit,
    initialPassword() {
      const initial = getInitialPassword();
      if (initial === null) log.error("INITIAL_PASSWORD is missing, too short or still a placeholder");
      return initial;
    },
    async signIn(owner, password) {
      const supabase = await createClient();
      const { data, error } = await supabase.auth.signInWithPassword({ email: owner.loginEmail, password });
      if (error) return classifyPasswordError(error);
      await rememberSignInDevice(owner);
      await recordSecurityEvent({ userId: data.user.id, kind: "signed_in", sessionId: sessionIdFromAccessToken(data.session.access_token) });
      return "ok";
    },
    async setPassword(owner, password) {
      const { auth } = createAdminClient();
      const { error } = owner.userId
        ? await auth.admin.updateUserById(owner.userId, { password })
        : await auth.admin.createUser({ email: owner.loginEmail, password, email_confirm: true });
      if (!error) return "ok";
      if (ACCOUNT_EXISTS_CODES.has(error.code ?? "")) return "already_set";
      if (error.code === "weak_password") return "weak";
      log.error("password setup failed", { code: error.code ?? "unknown" });
      return "unavailable";
    },
  };
}

function finish(result: OwnerLoginResult): AuthFormState {
  if (result.type === "state") return result.state;
  redirect(result.type === "signed-in" ? sanitizeNext(result.next, "/") : LOGIN_PATHS.passwordChanged);
}

export async function signIn(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return finish(await runSignIn(deps(), formData));
}

export async function setUpPassword(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  return finish(await runSetup(deps(), formData));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  const { live } = await getLiveUser(supabase).catch(() => ({ live: null }));
  if (live) await recordSecurityEvent({ userId: live.user.id, kind: "signed_out", sessionId: live.sessionId });
  await clearLocalSession(supabase);
  redirect("/login?signedOut=1");
}
