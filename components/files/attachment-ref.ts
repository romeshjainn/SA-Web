import type { AttachmentRef } from "@/lib/files/types";
import type { DocumentFile } from "@/lib/types";

export type StoredFileRef = Pick<AttachmentRef, "id" | "sha256" | "sizeBytes" | "wrappedKey">;

export function storedFileRef(file: DocumentFile): StoredFileRef | null {
  if (!file.sha256 || !file.wrappedKey || typeof file.sizeBytes !== "number") return null;
  return { id: file.id, sha256: file.sha256, sizeBytes: file.sizeBytes, wrappedKey: file.wrappedKey };
}

export function documentFileFromAttachment(attachment: AttachmentRef): DocumentFile {
  return {
    id: attachment.id,
    name: attachment.name,
    kind: attachment.kind,
    sizeKb: Math.max(1, Math.round(attachment.sizeBytes / 1024)),
    mime: attachment.mime,
    sizeBytes: attachment.sizeBytes,
    sha256: attachment.sha256,
    wrappedKey: attachment.wrappedKey,
  };
}

export const ATTACHMENT_ACCEPT =
  "application/pdf,image/png,image/jpeg,image/webp,image/gif,image/heic,image/heif,.pdf,.png,.jpg,.jpeg,.webp,.gif,.heic,.heif";
