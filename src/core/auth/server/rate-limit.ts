import "server-only";
import type { Db } from "@/core/data/server";
import { logger } from "@/core/logging";
import { rateLimited } from "./errors";
import { pepperHmac } from "./pepper";

/**
 * DB-backed fixed-window rate limits (AUTH_DESIGN §4, THREAT_MODEL G-09) over the SECURITY
 * DEFINER function `auth_rate_limit_hit`. Bucket keys are HMAC(pepper, "rl|<rule>|<kind>|<value>"),
 * so neither IPs nor emails are stored in clear. Every bucket of a request is counted; if any is
 * over its limit the request fails with 429 + Retry-After (the largest wait). Soft limits only:
 * windows expire, nothing locks an account permanently.
 */
export interface RateRule {
  readonly window: number;
  readonly limit: number;
}

export const RATE_LIMITS = {
  prelogin_ip: { window: 60, limit: 30 },
  login_email: { window: 900, limit: 10 },
  login_ip: { window: 900, limit: 30 },
  signup_ip: { window: 3600, limit: 5 },
  recover_email: { window: 3600, limit: 5 },
  recover_ip: { window: 3600, limit: 20 },
  recover_finish_ip: { window: 3600, limit: 20 },
  reauth_user: { window: 900, limit: 10 },
} as const satisfies Record<string, RateRule>;

export type RateRuleName = keyof typeof RATE_LIMITS;

export interface RateBucket {
  rule: RateRuleName;
  /** Bucket subject: an IP, a normalised email or a user id. Hashed before it reaches the DB. */
  subject: string;
}

const log = logger.child({ module: "auth.rate_limit" });

/** Counts the hits in their own committed transaction, then throws 429 if any bucket is over. */
export async function enforceRateLimits(db: Db, pepper: Buffer, buckets: RateBucket[]): Promise<void> {
  let retryAfter = 0;
  const denied: RateRuleName[] = [];
  await db.withAnonymous(async (tx) => {
    for (const b of buckets) {
      const rule = RATE_LIMITS[b.rule];
      const key = pepperHmac(pepper, `rl|${b.rule}|${b.subject}`);
      const { rows } = await tx.query<{ allowed: boolean; retry_after: number }>(
        "select allowed, retry_after from public.auth_rate_limit_hit($1, $2, $3)",
        [key, rule.window, rule.limit],
      );
      const row = rows[0];
      if (!row || !row.allowed) {
        denied.push(b.rule);
        retryAfter = Math.max(retryAfter, row?.retry_after ?? rule.window);
      }
    }
  });
  if (denied.length > 0) {
    log.warn("auth.rate_limited", { rules: denied.join(","), retryAfter });
    throw rateLimited(retryAfter);
  }
}
