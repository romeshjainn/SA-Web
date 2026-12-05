import { currentSession, respond, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return runAuthRoute("auth.session", async () => {
    return respond(await currentSession(request));
  });
}
