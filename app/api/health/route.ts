import { connection } from "next/server";
import { appVersion } from "@/lib/security/version";

export async function GET() {
  await connection();
  return Response.json(
    { ok: true, version: appVersion() },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
