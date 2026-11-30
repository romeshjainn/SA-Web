import type { Envelope } from "@/lib/crypto/types";
import { downloadAttachment, type FilesSupabaseClient } from "@/lib/files/attachments";
import { isAttachmentError } from "@/lib/files/errors";
import type { AttachmentRef } from "@/lib/files/types";
import type { ShareAttachmentFetcher } from "@/lib/sharing/bundle";
import { ShareBundleError } from "@/lib/sharing/bundle";
import { ShareRequestError } from "@/lib/sharing/client";
import { isVaultSessionError } from "@/lib/vault/errors";
import type { DocumentFile } from "@/lib/types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHA256_RE = /^[0-9a-f]{64}$/;

export class ShareFileUnavailableError extends Error {
  constructor() {
    super("Some files in these documents haven't been uploaded to your vault yet, so they can't be shared.");
    this.name = "ShareFileUnavailableError";
  }
}

function isEnvelope(value: unknown): value is Envelope {
  if (typeof value !== "object" || value === null) return false;
  const env = value as Record<string, unknown>;
  return env.v === 1 && typeof env.iv === "string" && typeof env.ct === "string";
}

type DownloadRef = Pick<AttachmentRef, "id" | "sha256" | "sizeBytes" | "wrappedKey">;

export function attachmentRefOf(file: DocumentFile): DownloadRef | null {
  const nested: unknown = (file as DocumentFile & { attachment?: unknown }).attachment;
  const candidate: unknown =
    nested ?? { id: file.id, sha256: file.sha256, sizeBytes: file.sizeBytes, wrappedKey: file.wrappedKey };
  if (typeof candidate !== "object" || candidate === null) return null;
  const ref = candidate as Record<string, unknown>;
  if (typeof ref.id !== "string" || !UUID_RE.test(ref.id)) return null;
  if (typeof ref.sha256 !== "string" || !SHA256_RE.test(ref.sha256)) return null;
  if (typeof ref.sizeBytes !== "number" || !Number.isSafeInteger(ref.sizeBytes) || ref.sizeBytes <= 0) return null;
  if (!isEnvelope(ref.wrappedKey)) return null;
  return { id: ref.id, sha256: ref.sha256, sizeBytes: ref.sizeBytes, wrappedKey: ref.wrappedKey };
}

export function missingAttachmentCount(files: DocumentFile[]) {
  return files.filter((file) => !attachmentRefOf(file)).length;
}

export type ShareAttachmentFetcherInput = {
  supabase: FilesSupabaseClient;
  userId: string;
  vaultKey: CryptoKey;
  onFile?: (done: number) => void;
  download?: typeof downloadAttachment;
};

export function createShareAttachmentFetcher({
  supabase,
  userId,
  vaultKey,
  onFile,
  download = downloadAttachment,
}: ShareAttachmentFetcherInput): ShareAttachmentFetcher {
  let done = 0;
  return async (_document, file) => {
    const attachment = attachmentRefOf(file);
    if (!attachment) throw new ShareFileUnavailableError();
    const { bytes } = await download({ attachment, userId, supabase, vaultKey });
    onFile?.(++done);
    return bytes;
  };
}

export const SHARE_CREATE_FALLBACK = "The link couldn't be created. Try again.";

export function shareErrorMessage(error: unknown, fallback = SHARE_CREATE_FALLBACK) {
  if (error instanceof ShareRequestError || error instanceof ShareBundleError || error instanceof ShareFileUnavailableError)
    return error.message;
  if (isVaultSessionError(error)) return "Your vault is locked. Unlock it and try again.";
  if (isAttachmentError(error)) return error.message;
  return fallback;
}
