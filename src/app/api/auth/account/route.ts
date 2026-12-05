import { assertSameOriginMutation, deleteAccount, respond, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(request: Request): Promise<Response> {
  return runAuthRoute("auth.account_delete", async () => {
    assertSameOriginMutation(request);
    return respond(await deleteAccount(request));
  });
}
