"use server";

import { redirect } from "next/navigation";
import { sanitizeNext } from "@/lib/auth/redirect";
import type { AuthFormState } from "@/lib/auth/form-state";
import type { LoginParams } from "@/lib/auth/login-verifier";
import { AUTH_MESSAGES, classifyPasswordError, LOGIN_PATHS } from "@/lib/auth/messages";
import { getLoginKdf, getVaultOwner, LOGIN_KDF_KEY } from "@/lib/auth/owner";
import { clearLocalSession, getLiveUser, recordSecurityEvent } from "@/lib/auth/server-session";
import { VaultSetupError } from "@/lib/auth/setup-error";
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
      if (error) {
        const outcome = classifyPasswordError(error);
        if (outcome !== "wrong") log.error("sign-in failed", { code: error.code ?? "unknown", status: error.status ?? 0 });
        return outcome;
      }
      await rememberSignInDevice(owner);
      await recordSecurityEvent({ userId: data.user.id, kind: "signed_in", sessionId: sessionIdFromAccessToken(data.session.access_token) });
      return "ok";
    },
    async setPassword(owner, password, kdf) {
      const app_metadata = { [LOGIN_KDF_KEY]: kdf };
      const { auth } = createAdminClient();
      const { error } = owner.userId
        ? await auth.admin.updateUserById(owner.userId, { password, email_confirm: true, app_metadata })
        : await auth.admin.createUser({ email: owner.loginEmail, password, email_confirm: true, app_metadata });
      if (!error) return "ok";
      if (ACCOUNT_EXISTS_CODES.has(error.code ?? "")) return "already_set";
      if (error.code === "weak_password") return "weak";
      const current = await getVaultOwner().catch(() => null);
      if (current?.passwordSetAt) return "already_set";
      log.error("password setup failed", { code: error.code ?? "unknown", status: error.status ?? 0 });
      return "unavailable";
    },
  };
}

function finish(result: OwnerLoginResult): AuthFormState {
  if (result.type === "state") return result.state;
  redirect(result.type === "signed-in" ? sanitizeNext(result.next, "/") : LOGIN_PATHS.passwordChanged);
}

export async function getLoginParams(): Promise<LoginParams> {
  try {
    const owner = await getVaultOwner();
    if (!owner.passwordSetAt || !owner.userId) return { mode: "initial" };
    const kdf = await getLoginKdf(owner.userId);
    return kdf ? { mode: "derived", kdf } : { mode: "legacy" };
  } catch (error) {
    log.error("sign-in settings unavailable", { error });
    return { mode: "error", message: error instanceof VaultSetupError ? AUTH_MESSAGES.misconfigured : AUTH_MESSAGES.unavailable };
  }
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
