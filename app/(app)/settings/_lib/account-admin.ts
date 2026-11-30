import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

export const USER_BUCKETS = ["attachments", "shares"] as const;
export type UserBucket = (typeof USER_BUCKETS)[number];

export type StorageEntry = { name: string; isFolder: boolean };

export type AccountAdmin = {
  listObjects(bucket: UserBucket, prefix: string, offset: number, limit: number): Promise<StorageEntry[]>;
  removeObjects(bucket: UserBucket, paths: string[]): Promise<void>;
  deleteUser(userId: string): Promise<void>;
  rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean>;
};

export class AccountAdminError extends Error {
  readonly code: "storage" | "delete_user" | "rate_limit";

  constructor(code: AccountAdminError["code"]) {
    super("Account operation failed");
    this.name = "AccountAdminError";
    this.code = code;
  }
}

const PAGE_SIZE = 1000;
const REMOVE_BATCH = 100;
const MAX_DEPTH = 4;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function listAll(admin: AccountAdmin, bucket: UserBucket, prefix: string): Promise<StorageEntry[]> {
  const entries: StorageEntry[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const page = await admin.listObjects(bucket, prefix, offset, PAGE_SIZE);
    entries.push(...page);
    if (page.length < PAGE_SIZE) return entries;
  }
}

async function collectFiles(admin: AccountAdmin, bucket: UserBucket, prefix: string, depth: number): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await listAll(admin, bucket, prefix)) {
    if (!entry.name || entry.name.includes("/") || entry.name === "." || entry.name === "..") continue;
    const path = `${prefix}/${entry.name}`;
    if (entry.isFolder) {
      if (depth < MAX_DEPTH) files.push(...(await collectFiles(admin, bucket, path, depth + 1)));
    } else {
      files.push(path);
    }
  }
  return files;
}

export async function purgeUserStorage(admin: AccountAdmin, userId: string): Promise<number> {
  if (!UUID_RE.test(userId)) throw new AccountAdminError("storage");
  let removed = 0;
  for (const bucket of USER_BUCKETS) {
    const files = await collectFiles(admin, bucket, userId, 1);
    for (let index = 0; index < files.length; index += REMOVE_BATCH) {
      const batch = files.slice(index, index + REMOVE_BATCH);
      if (batch.some((path) => !path.startsWith(`${userId}/`))) throw new AccountAdminError("storage");
      await admin.removeObjects(bucket, batch);
      removed += batch.length;
    }
  }
  return removed;
}

export async function deleteAccountCompletely(admin: AccountAdmin, userId: string): Promise<void> {
  try {
    await purgeUserStorage(admin, userId);
  } catch {
    throw new AccountAdminError("storage");
  }
  try {
    await admin.deleteUser(userId);
  } catch {
    throw new AccountAdminError("delete_user");
  }
  await purgeUserStorage(admin, userId).catch(() => undefined);
}

export function createSupabaseAccountAdmin(client: SupabaseClient<Database>): AccountAdmin {
  return {
    async listObjects(bucket, prefix, offset, limit) {
      const { data, error } = await client.storage.from(bucket).list(prefix, { limit, offset, sortBy: { column: "name", order: "asc" } });
      if (error) throw new AccountAdminError("storage");
      return (data ?? []).map((entry) => ({ name: entry.name, isFolder: entry.id === null }));
    },
    async removeObjects(bucket, paths) {
      const { error } = await client.storage.from(bucket).remove(paths);
      if (error) throw new AccountAdminError("storage");
    },
    async deleteUser(userId) {
      const { error } = await client.auth.admin.deleteUser(userId);
      if (error) throw new AccountAdminError("delete_user");
    },
    async rateLimit(key, max, windowSeconds) {
      const { data, error } = await client.rpc("check_rate_limit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
      if (error) throw new AccountAdminError("rate_limit");
      return data === true;
    },
  };
}
