import { parseJsonBody } from "@/core/validation";
import { assertSameOriginMutation, AUTH_BODY_LIMIT, authSchemas, signup, respond, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return runAuthRoute("auth.signup", async () => {
    assertSameOriginMutation(request);
    const body = await parseJsonBody(request, authSchemas.signupBody, { maxBytes: AUTH_BODY_LIMIT });
    return respond(await signup(request, body));
  });
}
