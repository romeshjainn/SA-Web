export type BackupErrorCode =
  | "corrupted"
  | "unsupported_format"
  | "unsupported_version"
  | "invalid_format"
  | "wrong_password"
  | "key_derivation_failed"
  | "tampered"
  | "vault_key_not_extractable"
  | "invalid_input";

const MESSAGES: Record<BackupErrorCode, string> = {
  corrupted: "The backup file is incomplete or corrupted.",
  unsupported_format: "This file is not a Vault backup.",
  unsupported_version: "This backup was made by a newer version of Vault.",
  invalid_format: "The backup file is malformed.",
  wrong_password: "The master password for this backup is incorrect, or the backup is damaged.",
  key_derivation_failed: "Vault couldn't check the master password on this device. Close other tabs or apps and try again.",
  tampered: "The backup failed its integrity check. It was modified or damaged.",
  vault_key_not_extractable: "The Vault key cannot be used to create a backup.",
  invalid_input: "The backup could not be created from the given data.",
};

export class BackupError extends Error {
  readonly code: BackupErrorCode;

  constructor(code: BackupErrorCode) {
    super(MESSAGES[code]);
    this.name = "BackupError";
    this.code = code;
  }
}

export function isBackupError(error: unknown): error is BackupError {
  return error instanceof BackupError;
}

export function backupErrorMessage(code: BackupErrorCode): string {
  return MESSAGES[code];
}
