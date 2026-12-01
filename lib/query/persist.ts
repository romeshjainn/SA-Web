import { decryptJson, encryptJson, isEnvelope } from "@/lib/crypto/aead";
import { queryAad } from "@/lib/crypto/aad";
import type { SyncEngine } from "@/lib/sync/engine";
import type { PersistedQuery, QueryPersister } from "@/lib/query/query-cache";

export type QueryStorage = Pick<SyncEngine, "readQuery" | "writeQuery" | "clearQueries">;

function parsePersisted(value: unknown): PersistedQuery | null {
  if (typeof value !== "object" || value === null) return null;
  const { data, updatedAt, stale } = value as Record<string, unknown>;
  if (data === undefined || typeof updatedAt !== "number" || typeof stale !== "boolean") return null;
  return { data, updatedAt, stale };
}

export function createEncryptedPersister(options: { storage: QueryStorage; userId: string; vaultKey: CryptoKey }): QueryPersister {
  const { storage, userId, vaultKey } = options;
  return {
    async read(key) {
      const envelope = await storage.readQuery(key);
      if (!isEnvelope(envelope)) return null;
      try {
        return parsePersisted(await decryptJson<unknown>(vaultKey, envelope, queryAad(userId, key)));
      } catch {
        await storage.clearQueries(key);
        return null;
      }
    },
    async write(key, entry) {
      await storage.writeQuery(key, await encryptJson(vaultKey, entry, queryAad(userId, key)));
    },
    remove: (prefix) => storage.clearQueries(prefix),
  };
}
