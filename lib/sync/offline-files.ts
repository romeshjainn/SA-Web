import { classifySyncError } from "@/lib/sync/errors";
import type { SyncEngine } from "@/lib/sync/engine";
import type { OfflineFileFailure } from "@/lib/sync/types";

export type OfflineFile = { id: string; sha256: string; sizeBytes: number };

export type OfflineFilesProgress = {
  done: number;
  total: number;
  bytesDone: number;
  bytesTotal: number;
};

export type OfflineFilesResult = {
  downloaded: number;
  verified: number;
  repaired: number;
  removed: number;
  failures: OfflineFileFailure[];
  aborted: boolean;
  stoppedForQuota: boolean;
};

export type OfflineFilesSummary = { total: number; totalBytes: number; cached: number; cachedBytes: number };

export type OfflineFilesEngine = Pick<SyncEngine, "cacheAttachment" | "getCachedAttachment" | "removeCachedAttachment" | "cachedAttachmentIds">;

export type SpaceCheck = { ok: true } | { ok: false; neededBytes: number; availableBytes: number };

const SPACE_HEADROOM = 1.1;

export function summarizeOfflineFiles(files: readonly OfflineFile[], cachedIds: ReadonlySet<string>): OfflineFilesSummary {
  let totalBytes = 0;
  let cached = 0;
  let cachedBytes = 0;
  for (const file of files) {
    totalBytes += file.sizeBytes;
    if (cachedIds.has(file.id)) {
      cached++;
      cachedBytes += file.sizeBytes;
    }
  }
  return { total: files.length, totalBytes, cached, cachedBytes };
}

export function checkSpace(neededBytes: number, estimate: { usageBytes: number; quotaBytes: number } | null): SpaceCheck {
  if (!estimate || estimate.quotaBytes <= 0 || neededBytes <= 0) return { ok: true };
  const availableBytes = Math.max(0, estimate.quotaBytes - estimate.usageBytes);
  return availableBytes >= neededBytes * SPACE_HEADROOM ? { ok: true } : { ok: false, neededBytes, availableBytes };
}

function failureReason(error: unknown): OfflineFileFailure["reason"] {
  const code = (error as { code?: unknown } | null)?.code;
  if (code === "hash_mismatch" || code === "size_mismatch") return "integrity";
  const sync = classifySyncError(error);
  if (sync.code === "local_quota") return "quota";
  if (sync.code === "local_storage") return "storage";
  return "network";
}

export async function downloadOfflineFiles(options: {
  files: readonly OfflineFile[];
  engine: OfflineFilesEngine;
  fetchCiphertext: (file: OfflineFile, signal?: AbortSignal) => Promise<Uint8Array>;
  onProgress?: (progress: OfflineFilesProgress) => void;
  signal?: AbortSignal;
}): Promise<OfflineFilesResult> {
  const { files, engine, signal } = options;
  const result: OfflineFilesResult = {
    downloaded: 0,
    verified: 0,
    repaired: 0,
    removed: 0,
    failures: [],
    aborted: false,
    stoppedForQuota: false,
  };
  const live = new Set(files.map((file) => file.id));
  const cachedIds = await engine.cachedAttachmentIds();
  for (const id of cachedIds) {
    if (live.has(id)) continue;
    await engine.removeCachedAttachment(id).catch(() => undefined);
    result.removed++;
  }

  const bytesTotal = files.reduce((sum, file) => sum + file.sizeBytes, 0);
  let bytesDone = 0;
  const report = (done: number) => options.onProgress?.({ done, total: files.length, bytesDone, bytesTotal });
  report(0);

  for (const [index, file] of files.entries()) {
    if (signal?.aborted) {
      result.aborted = true;
      break;
    }
    let needsDownload = true;
    if (cachedIds.has(file.id)) {
      const cached = await engine.getCachedAttachment(file.id, file.sha256).catch(() => null);
      if (cached) {
        needsDownload = false;
        result.verified++;
      } else {
        result.repaired++;
      }
    }
    if (needsDownload) {
      try {
        const ciphertext = await options.fetchCiphertext(file, signal);
        const stored = await engine.cacheAttachment(file.id, ciphertext);
        if (!stored) {
          result.failures.push({ id: file.id, reason: "storage" });
        } else if (!(await engine.getCachedAttachment(file.id, file.sha256))) {
          result.failures.push({ id: file.id, reason: "integrity" });
        } else {
          result.downloaded++;
        }
      } catch (error) {
        if (signal?.aborted) {
          result.aborted = true;
          break;
        }
        const reason = failureReason(error);
        result.failures.push({ id: file.id, reason });
        if (reason === "quota") {
          result.stoppedForQuota = true;
          break;
        }
      }
    }
    bytesDone += file.sizeBytes;
    report(index + 1);
  }
  return result;
}
