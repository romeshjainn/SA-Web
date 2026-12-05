import { assertSameOriginMutation, logout, respond, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return runAuthRoute("auth.logout", async () => {
    assertSameOriginMutation(request);
    return respond(await logout(request));
  });
}
