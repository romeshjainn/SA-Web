import { parseJsonBody } from "@/core/validation";
import { assertSameOriginMutation, AUTH_BODY_LIMIT, authSchemas, changePassword, respond, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return runAuthRoute("auth.password", async () => {
    assertSameOriginMutation(request);
    const body = await parseJsonBody(request, authSchemas.passwordBody, { maxBytes: AUTH_BODY_LIMIT });
    return respond(await changePassword(request, body));
  });
}
