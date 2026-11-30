import { createLogger } from "@/lib/security/logger";
import { authorizeOwner } from "@/lib/sharing/server/auth";
import { json } from "@/lib/sharing/server/http";
import { createSupabaseRevokeStore, handleRevokeShare } from "@/lib/sharing/server/owner";

const log = createLogger("api.shares.revoke");

export async function POST(request: Request, ctx: RouteContext<"/api/shares/[id]/revoke">) {
  const auth = await authorizeOwner(request, { mutation: true });
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  try {
    const result = await handleRevokeShare(id, auth.userId, createSupabaseRevokeStore(auth.supabase));
    return json(result.body, result.httpStatus);
  } catch (error) {
    log.error("share revoke failed", { error });
    return json({ error: "unavailable" }, 503);
  }
}
