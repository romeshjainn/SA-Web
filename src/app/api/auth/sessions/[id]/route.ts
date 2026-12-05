import { assertSameOriginMutation, respond, revokeSession, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(request: Request, ctx: { params: Promise<{ id: string }> }): Promise<Response> {
  return runAuthRoute("auth.session_revoke", async () => {
    assertSameOriginMutation(request);
    const { id } = await ctx.params;
    return respond(await revokeSession(request, id));
  });
}
