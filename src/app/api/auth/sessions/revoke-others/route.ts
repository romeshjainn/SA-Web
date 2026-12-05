import { assertSameOriginMutation, revokeOtherSessions, respond, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return runAuthRoute("auth.sessions_revoke_others", async () => {
    assertSameOriginMutation(request);
    return respond(await revokeOtherSessions(request));
  });
}
