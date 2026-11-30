import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { SHARE_BUCKET, SHARE_BUNDLE_OBJECT } from "./constants";

export type VaultSupabaseClient = SupabaseClient<Database>;

export function shareFolder(userId: string, shareId: string) {
  return `${userId}/${shareId}`;
}

export function shareObjectPath(userId: string, shareId: string, objectId: string) {
  return `${shareFolder(userId, shareId)}/${objectId}`;
}

export function shareBundlePath(userId: string, shareId: string) {
  return shareObjectPath(userId, shareId, SHARE_BUNDLE_OBJECT);
}

const LIST_PAGE = 1000;

export async function listShareObjects(client: VaultSupabaseClient, userId: string, shareId: string): Promise<string[]> {
  const folder = shareFolder(userId, shareId);
  const names: string[] = [];
  for (let offset = 0; ; offset += LIST_PAGE) {
    const { data, error } = await client.storage.from(SHARE_BUCKET).list(folder, { limit: LIST_PAGE, offset });
    if (error) throw new Error("Share storage listing failed.", { cause: error });
    for (const entry of data) if (entry.id !== null && entry.name) names.push(entry.name);
    if (data.length < LIST_PAGE) return names;
  }
}

export async function removeShareFolder(client: VaultSupabaseClient, userId: string, shareId: string): Promise<number> {
  const names = await listShareObjects(client, userId, shareId);
  if (names.length === 0) return 0;
  const paths = names.map((name) => shareObjectPath(userId, shareId, name));
  for (let i = 0; i < paths.length; i += LIST_PAGE) {
    const { error } = await client.storage.from(SHARE_BUCKET).remove(paths.slice(i, i + LIST_PAGE));
    if (error) throw new Error("Share storage removal failed.", { cause: error });
  }
  return paths.length;
}
