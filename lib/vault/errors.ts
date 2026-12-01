export type VaultSessionErrorCode =
  | "locked"
  | "not_ready"
  | "wrong_password"
  | "invalid_recovery_key"
  | "wrong_recovery_key"
  | "no_recovery"
  | "rate_limited"
  | "weak_password"
  | "same_password"
  | "already_setup"
  | "conflict"
  | "offline"
  | "network"
  | "server"
  | "signed_out"
  | "corrupt_keyring"
  | "insecure_context";

const MESSAGES: Record<VaultSessionErrorCode, string> = {
  locked: "Vault is locked.",
  not_ready: "Vault isn't ready yet. Try again in a moment.",
  wrong_password: "Incorrect master password.",
  invalid_recovery_key: "That recovery key isn't valid. Check it for typos.",
  wrong_recovery_key: "This recovery key doesn't match your vault.",
  no_recovery: "No recovery key is set up for this vault.",
  rate_limited: "Too many attempts. Wait a moment and try again.",
  weak_password: "Choose a stronger master password.",
  same_password: "Choose a password that's different from your current one.",
  already_setup: "This vault was already set up, possibly on another device. Unlock it instead.",
  conflict: "Your vault keys changed on another device. Try again.",
  offline: "You're offline. Connect to the internet and try again.",
  network: "Couldn't reach Vault. Check your connection and try again.",
  server: "Vault couldn't save this change. Try again.",
  signed_out: "You're signed out. Sign in again to open your vault.",
  corrupt_keyring: "Your vault keys couldn't be read. Contact support before making changes.",
  insecure_context: "This address can't encrypt your vault. Open Vault over HTTPS or on localhost.",
};

export class VaultSessionError extends Error {
  readonly code: VaultSessionErrorCode;
  readonly retryAfterMs: number;

  constructor(code: VaultSessionErrorCode, retryAfterMs = 0) {
    super(MESSAGES[code]);
    this.name = "VaultSessionError";
    this.code = code;
    this.retryAfterMs = retryAfterMs;
  }
}

export function isVaultSessionError(error: unknown): error is VaultSessionError {
  return error instanceof VaultSessionError;
}

export function vaultSessionMessage(error: unknown): string {
  return isVaultSessionError(error) ? error.message : MESSAGES.network;
}
