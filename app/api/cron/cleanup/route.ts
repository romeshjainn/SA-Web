import { connection } from "next/server";
import { createLogger } from "@/lib/security/logger";
import { createAdminClient } from "@/lib/supabase/admin";
import { getServerEnv } from "@/lib/supabase/server-env";
import { createSupabaseCleanupStore, runCleanup } from "@/lib/sharing/server/cleanup";
import { json } from "@/lib/sharing/server/http";
import { bearerMatches } from "@/lib/sharing/server/secrets";

const log = createLogger("api.cron.cleanup");

export async function GET(request: Request) {
  await connection();
  const authorization = request.headers.get("authorization");
  let secret: string;
  try {
    secret = getServerEnv().cronSecret;
  } catch (error) {
    log.error("cron misconfigured", { error });
    return json({ error: "unavailable" }, 503);
  }
  if (!bearerMatches(authorization, secret)) return json({ error: "unauthorized" }, 401);

  try {
    const report = await runCleanup(createSupabaseCleanupStore(createAdminClient()));
    log.info("cleanup finished", report);
    return json({ ok: true, ...report });
  } catch (error) {
    log.error("cleanup failed", { error });
    return json({ error: "cleanup_failed" }, 500);
  }
}
