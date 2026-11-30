export type FileValidationCode = "empty" | "too_large" | "unsupported_type" | "type_mismatch" | "unreadable";
export type UploadErrorCode = "network" | "aborted" | "rejected" | "server" | "encrypt_failed";
export type DownloadErrorCode = "network" | "aborted" | "not_found" | "server" | "offline";
export type IntegrityErrorCode = "hash_mismatch" | "size_mismatch" | "decrypt_failed" | "content_mismatch";
export type PreviewErrorCode = "unsupported" | "failed";
export type DeleteErrorCode = "network" | "server";

const VALIDATION_MESSAGES: Record<FileValidationCode, string> = {
  empty: "This file is empty.",
  too_large: "Files can be up to 25 MB.",
  unsupported_type: "Only PDF, PNG, JPEG, WEBP, GIF and HEIC files are supported.",
  type_mismatch: "This file's contents don't match its type.",
  unreadable: "This file couldn't be read.",
};

const UPLOAD_MESSAGES: Record<UploadErrorCode, string> = {
  network: "Upload failed. Check your connection and try again.",
  aborted: "Upload cancelled.",
  rejected: "The server rejected this upload.",
  server: "Upload failed. Please try again.",
  encrypt_failed: "The file couldn't be encrypted.",
};

const DOWNLOAD_MESSAGES: Record<DownloadErrorCode, string> = {
  network: "Download failed. Check your connection and try again.",
  aborted: "Download cancelled.",
  not_found: "This file is no longer available.",
  server: "Download failed. Please try again.",
  offline: "This file isn't available offline.",
};

const INTEGRITY_MESSAGES: Record<IntegrityErrorCode, string> = {
  hash_mismatch: "This file failed its integrity check.",
  size_mismatch: "This file failed its integrity check.",
  decrypt_failed: "This file couldn't be decrypted.",
  content_mismatch: "This file failed its integrity check.",
};

const PREVIEW_MESSAGES: Record<PreviewErrorCode, string> = {
  unsupported: "Preview isn't available for this file type.",
  failed: "This file couldn't be previewed.",
};

const DELETE_MESSAGES: Record<DeleteErrorCode, string> = {
  network: "The file couldn't be deleted. Check your connection and try again.",
  server: "The file couldn't be deleted. Please try again.",
};

export class AttachmentError extends Error {
  readonly code: string;
  readonly retryable: boolean;

  constructor(name: string, code: string, message: string, retryable: boolean) {
    super(message);
    this.name = name;
    this.code = code;
    this.retryable = retryable;
  }
}

export class FileValidationError extends AttachmentError {
  declare readonly code: FileValidationCode;
  constructor(code: FileValidationCode) {
    super("FileValidationError", code, VALIDATION_MESSAGES[code], false);
  }
}

export class StorageFullError extends AttachmentError {
  declare readonly code: "quota_exceeded";
  constructor() {
    super("StorageFullError", "quota_exceeded", "Your Vault storage is full. Delete some files to add more.", false);
  }
}

export class UploadError extends AttachmentError {
  declare readonly code: UploadErrorCode;
  constructor(code: UploadErrorCode) {
    super("UploadError", code, UPLOAD_MESSAGES[code], code === "network" || code === "server");
  }
}

export class DownloadError extends AttachmentError {
  declare readonly code: DownloadErrorCode;
  constructor(code: DownloadErrorCode) {
    super("DownloadError", code, DOWNLOAD_MESSAGES[code], code === "network" || code === "server" || code === "offline");
  }
}

export class IntegrityError extends AttachmentError {
  declare readonly code: IntegrityErrorCode;
  constructor(code: IntegrityErrorCode) {
    super("IntegrityError", code, INTEGRITY_MESSAGES[code], false);
  }
}

export class PreviewError extends AttachmentError {
  declare readonly code: PreviewErrorCode;
  constructor(code: PreviewErrorCode) {
    super("PreviewError", code, PREVIEW_MESSAGES[code], code === "failed");
  }
}

export class DeleteError extends AttachmentError {
  declare readonly code: DeleteErrorCode;
  constructor(code: DeleteErrorCode) {
    super("DeleteError", code, DELETE_MESSAGES[code], true);
  }
}

export function isAttachmentError(error: unknown): error is AttachmentError {
  return error instanceof AttachmentError;
}

export function isAbortError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: unknown }).name === "AbortError"
  );
}
