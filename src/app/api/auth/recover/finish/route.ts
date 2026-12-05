import { parseJsonBody } from "@/core/validation";
import { assertSameOriginMutation, AUTH_BODY_LIMIT, authSchemas, recoverFinish, respond, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return runAuthRoute("auth.recover_finish", async () => {
    assertSameOriginMutation(request);
    const body = await parseJsonBody(request, authSchemas.recoverFinishBody, { maxBytes: AUTH_BODY_LIMIT });
    return respond(await recoverFinish(request, body));
  });
}
