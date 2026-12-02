import type { SupabaseClient } from "@supabase/supabase-js";
import { randomId } from "@/lib/crypto/random";
import type { Envelope } from "@/lib/crypto/types";
import type { Database } from "@/lib/supabase/database.types";
import { shareDownload } from "./blob-cache";
import { ciphertextSize, decryptAttachment, encryptAttachment, verifyCiphertext } from "./crypto";
import {
  AttachmentError,
  DeleteError,
  DownloadError,
  FileValidationError,
  IntegrityError,
  isAbortError,
  StorageFullError,
  UploadError,
} from "./errors";
import { withRetry, type RetryOptions } from "./retry";
import type { QueuedUpload } from "./upload-store";
import { validateAttachmentFile, validateSize } from "./sniff";
import { defaultTransport, TransportError, type AttachmentTransport } from "./transport";
import type { AttachmentBlobCache, AttachmentRef, DecryptedAttachment, ProgressHandler } from "./types";

export const ATTACHMENTS_BUCKET = "attachments";
export const SIGNED_DOWNLOAD_TTL_SECONDS = 60;

export type FilesSupabaseClient = SupabaseClient<Database>;

export type TransferRetryOptions = Pick<RetryOptions, "retries" | "baseDelayMs" | "maxDelayMs" | "sleep" | "random">;

type CommonParams = {
  userId: string;
  supabase: FilesSupabaseClient;
  signal?: AbortSignal;
  cache?: AttachmentBlobCache | null;
  transport?: AttachmentTransport;
  retry?: TransferRetryOptions;
};

export type UploadQueue = {
  put(upload: QueuedUpload): Promise<boolean>;
  remove(attachmentId: string): Promise<boolean>;
};

export type UploadAttachmentParams = CommonParams & {
  queue?: UploadQueue | null;
  file: Blob & { name?: string };
  vaultKey: CryptoKey;
  itemId?: string | null;
  onProgress?: ProgressHandler;
};

export type StoreEncryptedAttachmentParams = CommonParams & {
  id: string;
  itemId?: string | null;
  sizeBytes: number;
  sha256: string;
  wrappedKey: Envelope;
  ciphertext: Uint8Array<ArrayBuffer>;
  onProgress?: ProgressHandler;
};

export type DownloadCiphertextParams = CommonParams & {
  attachment: Pick<AttachmentRef, "id" | "sha256" | "sizeBytes">;
  onProgress?: ProgressHandler;
};

export type DownloadAttachmentParams = DownloadCiphertextParams & {
  attachment: Pick<AttachmentRef, "id" | "sha256" | "sizeBytes" | "wrappedKey">;
  vaultKey: CryptoKey;
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHA256_RE = /^[0-9a-f]{64}$/;

export type DeleteAttachmentParams = CommonParams & { attachmentId: string; queue?: UploadQueue | null };

export type ReplaceAttachmentParams = UploadAttachmentParams & { previousId: string };

export type ReplaceAttachmentResult = { attachment: AttachmentRef; previousDeleted: boolean };

class RetryableFailure extends Error {
  constructor() {
    super("Retryable failure.");
    this.name = "RetryableFailure";
  }
}

type BackendError = { message?: unknown; code?: unknown; status?: unknown; statusCode?: unknown };

function statusOf(error: unknown, fallback?: number): number | undefined {
  if (typeof error === "object" && error !== null) {
    const e = error as BackendError;
    if (typeof e.status === "number" && e.status > 0) return e.status;
    if (typeof e.statusCode === "string" && /^\d{3}$/.test(e.statusCode)) return Number(e.statusCode);
    if (typeof e.statusCode === "number") return e.statusCode;
  }
  return fallback && fallback > 0 ? fallback : undefined;
}

function isTransientStatus(status: number | undefined): boolean {
  return status === undefined || status === 408 || status === 425 || status === 429 || status >= 500;
}

function messageOf(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const message = (error as BackendError).message;
    if (typeof message === "string") return message;
  }
  return "";
}

function codeOf(error: unknown): string {
  if (typeof error === "object" && error !== null) {
    const code = (error as BackendError).code;
    if (typeof code === "string") return code;
  }
  return "";
}

function isTransientDbError(error: unknown, status: number): boolean {
  if (/^(22|23|42|P0|PGRST)/.test(codeOf(error))) return false;
  return isTransientStatus(statusOf(error, status));
}

export function isQuotaExceededError(error: unknown): boolean {
  return messageOf(error).includes("VAULT_QUOTA_EXCEEDED");
}

export function objectPath(userId: string, attachmentId: string): string {
  return `${userId}/${attachmentId}`;
}

function retryOptions(params: CommonParams): RetryOptions {
  return {
    ...params.retry,
    signal: params.signal,
    shouldRetry: (error) => error instanceof RetryableFailure,
  };
}

function cleanupRetryOptions(params: CommonParams): RetryOptions {
  return { ...params.retry, shouldRetry: (error) => error instanceof RetryableFailure };
}

async function removeObject(params: CommonParams, path: string, options: RetryOptions): Promise<void> {
  await withRetry(async () => {
    const { error } = await params.supabase.storage.from(ATTACHMENTS_BUCKET).remove([path]);
    if (!error) return;
    if (isTransientStatus(statusOf(error))) throw new RetryableFailure();
    throw new DeleteError("server");
  }, options);
}

async function putObject(params: StoreEncryptedAttachmentParams, path: string, ciphertext: Uint8Array<ArrayBuffer>) {
  const transport = params.transport ?? defaultTransport;
  const total = ciphertext.byteLength;
  await withRetry(async () => {
    const { data, error } = await params.supabase.storage
      .from(ATTACHMENTS_BUCKET)
      .createSignedUploadUrl(path, { upsert: true });
    if (error || !data) {
      if (isTransientStatus(statusOf(error))) throw new RetryableFailure();
      throw new UploadError("rejected");
    }
    params.onProgress?.({ phase: "uploading", loaded: 0, total });
    let status: number;
    try {
      status = await transport.put(data.signedUrl, ciphertext, {
        headers: {
          "content-type": "application/octet-stream",
          "cache-control": "max-age=0",
          "x-upsert": "true",
        },
        signal: params.signal,
        onProgress: (loaded) => params.onProgress?.({ phase: "uploading", loaded: Math.min(loaded, total), total }),
      });
    } catch (error) {
      if (isAbortError(error)) throw error;
      throw new RetryableFailure();
    }
    if (status >= 200 && status < 300) return;
    if (isTransientStatus(status)) throw new RetryableFailure();
    if (status === 413) throw new FileValidationError("too_large");
    throw new UploadError("rejected");
  }, retryOptions(params));
}

async function insertRow(params: StoreEncryptedAttachmentParams, row: Database["public"]["Tables"]["attachments"]["Insert"]) {
  await withRetry(async () => {
    const { error, status } = await params.supabase.from("attachments").insert(row);
    if (!error) return;
    if (isQuotaExceededError(error)) throw new StorageFullError();
    if (codeOf(error) === "23505") {
      const existing = await params.supabase
        .from("attachments")
        .select("id, sha256, deleted")
        .eq("id", row.id)
        .maybeSingle();
      if (existing.data && existing.data.sha256 === row.sha256 && !existing.data.deleted) return;
      if (existing.error && isTransientStatus(statusOf(existing.error, existing.status))) throw new RetryableFailure();
      throw new UploadError("rejected");
    }
    if (isTransientDbError(error, status)) throw new RetryableFailure();
    throw new UploadError("rejected");
  }, retryOptions(params));
}

function toUploadError(error: unknown, signal?: AbortSignal): AttachmentError {
  if (signal?.aborted || isAbortError(error)) return new UploadError("aborted");
  if (error instanceof AttachmentError) return error;
  if (error instanceof RetryableFailure) return new UploadError("network");
  return new UploadError("server");
}

export async function storeEncryptedAttachment(params: StoreEncryptedAttachmentParams): Promise<void> {
  const { id, userId, signal, ciphertext } = params;
  if (!UUID_RE.test(id) || !SHA256_RE.test(params.sha256) || ciphertext.byteLength !== ciphertextSize(params.sizeBytes)) {
    throw new IntegrityError("size_mismatch");
  }
  validateSize(params.sizeBytes);
  const path = objectPath(userId, id);
  let objectMayExist = false;
  try {
    if (signal?.aborted) throw new UploadError("aborted");
    objectMayExist = true;
    await putObject(params, path, ciphertext);
    if (signal?.aborted) throw new UploadError("aborted");
    params.onProgress?.({ phase: "saving", loaded: 0, total: 1 });
    await insertRow(params, {
      id,
      user_id: userId,
      item_id: params.itemId ?? null,
      size_bytes: params.sizeBytes,
      sha256: params.sha256,
      wrapped_key: params.wrappedKey,
    });
    params.onProgress?.({ phase: "saving", loaded: 1, total: 1 });
  } catch (error) {
    if (objectMayExist) await removeObject(params, path, cleanupRetryOptions(params)).catch(() => undefined);
    throw toUploadError(error, signal);
  }
  if (params.cache) await params.cache.put(id, ciphertext).catch(() => undefined);
}

export async function uploadAttachment(params: UploadAttachmentParams): Promise<AttachmentRef> {
  const { file, userId, vaultKey, signal } = params;
  if (signal?.aborted) throw new UploadError("aborted");
  params.onProgress?.({ phase: "validating", loaded: 0, total: file.size });
  const validated = await validateAttachmentFile(file);
  const id = randomId();

  params.onProgress?.({ phase: "encrypting", loaded: 0, total: validated.size });
  let plaintext: Uint8Array;
  try {
    plaintext = new Uint8Array(await file.arrayBuffer());
  } catch {
    throw new FileValidationError("unreadable");
  }
  if (plaintext.byteLength !== validated.size) {
    plaintext.fill(0);
    throw new FileValidationError("unreadable");
  }
  let encrypted;
  try {
    encrypted = await encryptAttachment({ bytes: plaintext, userId, attachmentId: id, vaultKey });
  } finally {
    plaintext.fill(0);
  }
  params.onProgress?.({ phase: "encrypting", loaded: validated.size, total: validated.size });

  const stored = {
    id,
    itemId: params.itemId ?? null,
    sizeBytes: validated.size,
    sha256: encrypted.sha256,
    wrappedKey: encrypted.wrappedKey,
    ciphertext: encrypted.ciphertext,
  };
  if (signal?.aborted) throw new UploadError("aborted");
  const queued = await params.queue?.put({ ...stored, queuedAt: new Date().toISOString() });
  if (!queued) await storeEncryptedAttachment({ ...params, ...stored });

  return {
    id,
    name: validated.name,
    mime: validated.mime,
    kind: validated.kind,
    sizeBytes: validated.size,
    sha256: encrypted.sha256,
    wrappedKey: encrypted.wrappedKey,
    itemId: params.itemId ?? null,
  };
}

function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

async function readFromCache(params: DownloadCiphertextParams): Promise<Uint8Array | null> {
  const { cache, attachment } = params;
  if (!cache) return null;
  let cached: Uint8Array | null | undefined;
  try {
    cached = await cache.get(attachment.id);
  } catch {
    return null;
  }
  if (!cached) return null;
  try {
    await verifyCiphertext(cached, attachment);
    return cached;
  } catch {
    await cache.delete(attachment.id).catch(() => undefined);
    return null;
  }
}

async function fetchCiphertext(params: DownloadCiphertextParams): Promise<Uint8Array<ArrayBuffer>> {
  const { attachment, userId, signal } = params;
  const transport = params.transport ?? defaultTransport;
  const total = ciphertextSize(attachment.sizeBytes);
  return withRetry(async () => {
    const { data, error } = await params.supabase.storage
      .from(ATTACHMENTS_BUCKET)
      .createSignedUrl(objectPath(userId, attachment.id), SIGNED_DOWNLOAD_TTL_SECONDS);
    if (error || !data) {
      const status = statusOf(error);
      if (status === 404 || (status === 400 && /not.?found/i.test(messageOf(error)))) throw new DownloadError("not_found");
      if (isTransientStatus(status)) throw new RetryableFailure();
      throw new DownloadError("server");
    }
    params.onProgress?.({ phase: "downloading", loaded: 0, total });
    let result;
    try {
      result = await transport.get(data.signedUrl, {
        expectedBytes: total,
        signal,
        onProgress: (loaded) => params.onProgress?.({ phase: "downloading", loaded: Math.min(loaded, total), total }),
      });
    } catch (error) {
      if (isAbortError(error)) throw error;
      if (error instanceof TransportError && error.kind === "too_large") throw new IntegrityError("size_mismatch");
      throw new RetryableFailure();
    }
    if (result.status === 404 || result.status === 400) throw new DownloadError("not_found");
    if (!result.body) {
      if (isTransientStatus(result.status)) throw new RetryableFailure();
      throw new DownloadError("server");
    }
    return result.body;
  }, retryOptions(params));
}

function toDownloadError(error: unknown, signal?: AbortSignal): AttachmentError {
  if (signal?.aborted || isAbortError(error)) return new DownloadError("aborted");
  if (error instanceof AttachmentError) return error;
  if (error instanceof RetryableFailure) return new DownloadError(isOffline() ? "offline" : "network");
  return new DownloadError("server");
}

export async function downloadAttachmentCiphertext(params: DownloadCiphertextParams): Promise<Uint8Array> {
  const { attachment, signal } = params;
  if (signal?.aborted) throw new DownloadError("aborted");
  const cached = await readFromCache(params);
  if (cached) return cached;
  if (isOffline()) throw new DownloadError("offline");
  let ciphertext: Uint8Array<ArrayBuffer>;
  try {
    ciphertext = await shareDownload(
      params.supabase,
      `${params.userId}:${attachment.id}:${attachment.sha256}:${attachment.sizeBytes}`,
      { signal, onProgress: params.onProgress },
      (shared) => fetchCiphertext({ ...params, ...shared }),
    );
  } catch (error) {
    throw toDownloadError(error, signal);
  }
  params.onProgress?.({ phase: "verifying", loaded: 0, total: 1 });
  await verifyCiphertext(ciphertext, attachment);
  if (params.cache) await params.cache.put(attachment.id, ciphertext).catch(() => undefined);
  return ciphertext;
}

export async function downloadAttachment(params: DownloadAttachmentParams): Promise<DecryptedAttachment> {
  const { attachment, userId, vaultKey, signal } = params;
  const ciphertext = await downloadAttachmentCiphertext(params);
  if (signal?.aborted) throw new DownloadError("aborted");
  params.onProgress?.({ phase: "decrypting", loaded: 0, total: 1 });
  const decrypted = await decryptAttachment({
    ciphertext,
    userId,
    attachmentId: attachment.id,
    wrappedKey: attachment.wrappedKey,
    vaultKey,
  });
  params.onProgress?.({ phase: "decrypting", loaded: 1, total: 1 });
  return decrypted;
}

export async function deleteAttachment(params: DeleteAttachmentParams): Promise<void> {
  const { attachmentId, userId } = params;
  if (params.queue && (await params.queue.remove(attachmentId))) return;
  try {
    await withRetry(async () => {
      const { error, status } = await params.supabase
        .from("attachments")
        .update({ deleted: true })
        .eq("id", attachmentId)
        .eq("user_id", userId);
      if (!error) return;
      if (isTransientDbError(error, status)) throw new RetryableFailure();
      throw new DeleteError("server");
    }, retryOptions(params));
    await removeObject(params, objectPath(userId, attachmentId), retryOptions(params));
  } catch (error) {
    if (error instanceof DeleteError) throw error;
    if (error instanceof RetryableFailure) throw new DeleteError("network");
    throw new DeleteError("server");
  }
  if (params.cache) await params.cache.delete(attachmentId).catch(() => undefined);
}

export async function replaceAttachment(params: ReplaceAttachmentParams): Promise<ReplaceAttachmentResult> {
  const attachment = await uploadAttachment(params);
  if (params.signal?.aborted) {
    await deleteAttachment({ ...params, signal: undefined, attachmentId: attachment.id }).catch(() => undefined);
    throw new UploadError("aborted");
  }
  try {
    await deleteAttachment({ ...params, signal: undefined, attachmentId: params.previousId });
    return { attachment, previousDeleted: true };
  } catch {
    return { attachment, previousDeleted: false };
  }
}

export function attachmentBlob(decrypted: DecryptedAttachment): Blob {
  return new Blob([decrypted.bytes], { type: decrypted.mime });
}
