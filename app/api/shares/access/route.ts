import { createLogger } from "@/lib/security/logger";
import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicEnv } from "@/lib/supabase/env";
import { getServerEnv } from "@/lib/supabase/server-env";
import { shareAccessRequestSchema } from "@/lib/sharing/schemas";
import { createSupabaseAccessStore, handleShareAccess } from "@/lib/sharing/server/access";
import { isCrossSiteRequest, json, readJsonBody } from "@/lib/sharing/server/http";
import { clientIpFrom } from "@/lib/sharing/server/secrets";

const log = createLogger("api.shares.access");

export async function POST(request: Request) {
  if (isCrossSiteRequest(request, getPublicEnv().siteUrl)) return json({ status: "invalid_request" }, 403);
  const body = await readJsonBody(request);
  const parsed = body.ok ? shareAccessRequestSchema.safeParse(body.value) : null;
  if (!parsed?.success) return json({ status: "invalid_request" }, 400);

  try {
    const result = await handleShareAccess(
      {
        token: parsed.data.token,
        password: parsed.data.password,
        intent: parsed.data.intent,
        ip: clientIpFrom(request.headers),
        userAgent: request.headers.get("user-agent"),
      },
      createSupabaseAccessStore(createAdminClient()),
      { ipSalt: getServerEnv().shareIpSalt },
    );
    const headers = result.body.status === "rate_limited" && result.body.retryAfter
      ? { "Retry-After": String(result.body.retryAfter) }
      : undefined;
    return json(result.body, result.httpStatus, headers);
  } catch (error) {
    log.error("share access failed", { error });
    return json({ status: "unavailable" }, 503);
  }
}
