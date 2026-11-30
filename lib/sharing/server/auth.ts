import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getPublicEnv } from "@/lib/supabase/env";
import { isSameOrigin, json } from "./http";

type OwnerClient = Awaited<ReturnType<typeof createClient>>;

type Authorized = { ok: true; userId: string; supabase: OwnerClient };

export type OwnerAuthorization = Authorized | { ok: false; response: Response };

export async function authorizeOwnerWith(
  request: Request,
  supabase: OwnerClient,
  options: { mutation: boolean; siteUrl: string },
): Promise<OwnerAuthorization> {
  if (options.mutation && !isSameOrigin(request, options.siteUrl)) {
    return { ok: false, response: json({ error: "forbidden" }, 403) };
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return { ok: false, response: json({ error: "unauthorized" }, 401) };
  const { data: active, error: sessionError } = await supabase.rpc("vault_session_active");
  if (sessionError) return { ok: false, response: json({ error: "unavailable" }, 503) };
  if (active !== true) return { ok: false, response: json({ error: "unauthorized" }, 401) };
  return { ok: true, userId: data.user.id, supabase };
}

export async function authorizeOwner(request: Request, options: { mutation: boolean }): Promise<OwnerAuthorization> {
  return authorizeOwnerWith(request, await createClient(), { ...options, siteUrl: getPublicEnv().siteUrl });
}
