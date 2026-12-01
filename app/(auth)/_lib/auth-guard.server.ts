import "server-only";
import { cookies, headers } from "next/headers";
import type { VaultOwner } from "@/lib/auth/owner";
import { createLogger } from "@/lib/security/logger";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/supabase/server-env";
import { clientIpFrom, hashClientIp } from "@/lib/sharing/server/secrets";
import {
  checkAuthRateLimit,
  createSignInDeviceToken,
  ownerSubject,
  SIGN_IN_DEVICE_COOKIE,
  SIGN_IN_DEVICE_COOKIE_MAX_AGE_SECONDS,
  signInDeviceHash,
  type AuthRateLimitOutcome,
} from "./auth-guard";

const log = createLogger("auth.rate-limit");

export async function authRateLimit(owner: VaultOwner): Promise<AuthRateLimitOutcome> {
  try {
    const { shareIpSalt } = getServerEnv();
    const ownerHash = ownerSubject(shareIpSalt, owner);
    const deviceHash = signInDeviceHash(shareIpSalt, ownerHash, (await cookies()).get(SIGN_IN_DEVICE_COOKIE)?.value);
    const admin = createAdminClient();
    const outcome = await checkAuthRateLimit(
      { ipHash: hashClientIp(shareIpSalt, clientIpFrom(await headers())), ownerHash, deviceHash },
      async (key, max, windowSeconds) => {
        const { data, error } = await admin.rpc("check_rate_limit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
        if (error) log.error("rate limit query failed", { code: error.code ?? "unknown" });
        if (error) throw new Error("Rate limit check failed.", { cause: error });
        return data === true;
      },
    );
    if (outcome === "unavailable") log.error("sign-in rate limit check failed");
    return outcome;
  } catch (error) {
    log.error("sign-in rate limit unavailable", { error });
    return "unavailable";
  }
}

export async function rememberSignInDevice(owner: VaultOwner): Promise<void> {
  try {
    const { shareIpSalt } = getServerEnv();
    (await cookies()).set(SIGN_IN_DEVICE_COOKIE, createSignInDeviceToken(shareIpSalt, ownerSubject(shareIpSalt, owner)), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SIGN_IN_DEVICE_COOKIE_MAX_AGE_SECONDS,
    });
  } catch (error) {
    log.error("sign-in device cookie not set", { error });
  }
}
