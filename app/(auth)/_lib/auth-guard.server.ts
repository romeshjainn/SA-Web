import "server-only";
import { createHmac } from "node:crypto";
import { cookies, headers } from "next/headers";
import { createLogger } from "@/lib/security/logger";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/supabase/server-env";
import { clientIpFrom, hashClientIp } from "@/lib/sharing/server/secrets";
import {
  checkAuthRateLimit,
  createSignInDeviceToken,
  SIGN_IN_DEVICE_COOKIE,
  SIGN_IN_DEVICE_COOKIE_MAX_AGE_SECONDS,
  signInDeviceHash,
  type AuthRateLimitFlow,
  type AuthRateLimitOutcome,
} from "./auth-guard";

const log = createLogger("auth.rate-limit");

function emailHashOf(salt: string, email: string) {
  return createHmac("sha256", salt).update(`email:${email.toLowerCase()}`, "utf8").digest("hex");
}

export async function authRateLimit(flow: AuthRateLimitFlow, email: string): Promise<AuthRateLimitOutcome> {
  try {
    const { shareIpSalt } = getServerEnv();
    const ip = clientIpFrom(await headers());
    const emailHash = emailHashOf(shareIpSalt, email);
    const deviceHash =
      flow === "sign-in" ? signInDeviceHash(shareIpSalt, emailHash, (await cookies()).get(SIGN_IN_DEVICE_COOKIE)?.value) : null;
    const admin = createAdminClient();
    const outcome = await checkAuthRateLimit(
      flow,
      { ipHash: hashClientIp(shareIpSalt, ip), emailHash, deviceHash },
      async (key, max, windowSeconds) => {
        const { data, error } = await admin.rpc("check_rate_limit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
        if (error) throw new Error("Rate limit check failed.", { cause: error });
        return data === true;
      },
    );
    if (outcome === "unavailable") log.error("auth rate limit check failed", { flow });
    return outcome;
  } catch (error) {
    log.error("auth rate limit unavailable", { flow, error });
    return "unavailable";
  }
}

export async function rememberSignInDevice(email: string): Promise<void> {
  try {
    const { shareIpSalt } = getServerEnv();
    (await cookies()).set(SIGN_IN_DEVICE_COOKIE, createSignInDeviceToken(shareIpSalt, emailHashOf(shareIpSalt, email)), {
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
