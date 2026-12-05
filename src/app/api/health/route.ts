import { getDb } from "@/core/data/server";

// Node runtime: the data layer uses PGlite/pg. Always dynamic: health must reflect the live DB.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = { "cache-control": "no-store" } as const;

export async function GET(): Promise<Response> {
  let db: "ok" | "error" = "error";
  try {
    const conn = await getDb();
    // Runs as the RLS-scoped app role with no user, proving role + grants + schema are in place.
    const { rows } = await conn.withAnonymous((tx) =>
      tx.query<{ value: string }>("select value from public.app_meta where key = $1", ["schema"]),
    );
    if (rows.length === 1) db = "ok";
  } catch {
    // Deliberately swallowed: never expose driver errors, hosts or SQL to callers.
    db = "error";
  }
  return Response.json({ status: db === "ok" ? "ok" : "degraded", db }, { status: db === "ok" ? 200 : 503, headers: HEADERS });
}
