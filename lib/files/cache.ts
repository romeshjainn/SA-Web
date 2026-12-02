import type { SyncEngine } from "@/lib/sync/engine";
import type { UploadQueue } from "./attachments";
import type { AttachmentBlobCache } from "./types";

export type AttachmentCacheSource = Pick<SyncEngine, "cacheAttachment" | "getCachedAttachment" | "removeCachedAttachment">;

export function uploadQueueFromSyncEngine(engine: Pick<SyncEngine, "enqueueUpload" | "removeUpload">): UploadQueue {
  return {
    put: (upload) => engine.enqueueUpload(upload),
    remove: (id) => engine.removeUpload(id),
  };
}

export function attachmentCacheFromSyncEngine(engine: AttachmentCacheSource): AttachmentBlobCache {
  return {
    get: (id) => engine.getCachedAttachment(id),
    async put(id, ciphertext) {
      await engine.cacheAttachment(id, new Uint8Array(ciphertext));
    },
    delete: (id) => engine.removeCachedAttachment(id),
  };
}
