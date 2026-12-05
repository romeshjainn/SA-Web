import { vaultKeys, respond, runAuthRoute } from "@/core/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return runAuthRoute("vault.keys", async () => {
    return respond(await vaultKeys(request));
  });
}
