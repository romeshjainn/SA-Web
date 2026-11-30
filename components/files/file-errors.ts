import { AttachmentError } from "@/lib/files/errors";

export const VAULT_LOCKED_MESSAGE = "Unlock your vault to work with files.";
const FALLBACK_MESSAGE = "Something went wrong with this file. Please try again.";

export function fileErrorMessage(error: unknown): string {
  if (error instanceof AttachmentError) return error.message;
  if (error instanceof Error && error.name === "VaultLockedError") return VAULT_LOCKED_MESSAGE;
  return FALLBACK_MESSAGE;
}

export function isRetryableFileError(error: unknown): boolean {
  return error instanceof AttachmentError ? error.retryable : true;
}
