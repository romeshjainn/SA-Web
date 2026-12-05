import { parseJsonBody } from "@/core/validation";
import { assertSameOriginMutation, AUTH_BODY_LIMIT, authSchemas, prelogin, respond, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return runAuthRoute("auth.prelogin", async () => {
    assertSameOriginMutation(request);
    const body = await parseJsonBody(request, authSchemas.preloginBody, { maxBytes: AUTH_BODY_LIMIT });
    return respond(await prelogin(request, body));
  });
}
