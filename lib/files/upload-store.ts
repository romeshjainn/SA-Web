import { deleteDB, openDB, type DBSchema, type IDBPDatabase } from "idb";
import { z } from "zod";
import { isQuotaError, SyncError } from "@/lib/sync/errors";
import { envelopeSchema, timestampSchema } from "@/lib/sync/schema";

const queuedUploadSchema = z.object({
  id: z.uuid(),
  itemId: z.string().min(1).max(64).nullable(),
  sizeBytes: z.int().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  wrappedKey: envelopeSchema,
  ciphertext: z.instanceof(Uint8Array),
  queuedAt: timestampSchema,
});

export type QueuedUpload = Omit<z.infer<typeof queuedUploadSchema>, "ciphertext"> & { ciphertext: Uint8Array<ArrayBuffer> };

interface UploadSchema extends DBSchema {
  uploads: { key: string; value: QueuedUpload };
}

export type UploadStore = {
  put(upload: QueuedUpload): Promise<void>;
  get(id: string): Promise<QueuedUpload | null>;
  ids(): Promise<string[]>;
  delete(id: string): Promise<boolean>;
  close(): void;
  destroy(): Promise<void>;
};

const STORE = "uploads";

// A separate database: raising the version of `vault-<userId>` would stop a rolled-back build from opening it.
export function openUploadStore(userId: string): UploadStore {
  const name = `vault-uploads-${userId}`;
  let handle: Promise<IDBPDatabase<UploadSchema>> | null = null;

  function db() {
    if (!handle) {
      const opening = openDB<UploadSchema>(name, 1, {
        upgrade(database) {
          if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE, { keyPath: "id" });
        },
        blocking() {
          void opening.then((database) => database.close());
          handle = null;
        },
        terminated() {
          handle = null;
        },
      });
      handle = opening;
      opening.catch(() => {
        if (handle === opening) handle = null;
      });
    }
    return handle;
  }

  async function run<T>(fn: (database: IDBPDatabase<UploadSchema>) => Promise<T>): Promise<T> {
    try {
      return await fn(await db());
    } catch (error) {
      throw new SyncError(isQuotaError(error) ? "local_quota" : "local_storage");
    }
  }

  return {
    put: (upload) =>
      run(async (database) => {
        await database.put(STORE, queuedUploadSchema.parse(upload) as QueuedUpload);
      }),
    get: (id) => run(async (database) => (await database.get(STORE, id)) ?? null),
    ids: () => run((database) => database.getAllKeys(STORE)),
    delete: (id) =>
      run(async (database) => {
        const tx = database.transaction(STORE, "readwrite");
        const existed = (await tx.store.getKey(id)) !== undefined;
        await tx.store.delete(id);
        await tx.done;
        return existed;
      }),
    close() {
      const current = handle;
      handle = null;
      void current?.then((database) => database.close()).catch(() => undefined);
    },
    async destroy() {
      const current = handle;
      handle = null;
      if (current) (await current.catch(() => null))?.close();
      await deleteDB(name);
    },
  };
}
