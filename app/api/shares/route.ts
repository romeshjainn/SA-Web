import { createLogger } from "@/lib/security/logger";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOwner } from "@/lib/sharing/server/auth";
import { json, readJsonBody } from "@/lib/sharing/server/http";
import { createSupabaseCreateStore, handleCreateShare, listOwnerShares } from "@/lib/sharing/server/owner";

const log = createLogger("api.shares");

export async function POST(request: Request) {
  const auth = await authorizeOwner(request, { mutation: true });
  if (!auth.ok) return auth.response;
  const body = await readJsonBody(request);
  if (!body.ok) return json({ error: "invalid_request" }, 400);
  try {
    const result = await handleCreateShare(body.value, auth.userId, createSupabaseCreateStore(auth.supabase, createAdminClient()));
    return json(result.body, result.httpStatus);
  } catch (error) {
    log.error("share creation failed", { error });
    return json({ error: "unavailable" }, 503);
  }
}

export async function GET(request: Request) {
  const auth = await authorizeOwner(request, { mutation: false });
  if (!auth.ok) return auth.response;
  try {
    return json({ shares: await listOwnerShares(auth.supabase) });
  } catch (error) {
    log.error("share listing failed", { error });
    return json({ error: "unavailable" }, 503);
  }
}
