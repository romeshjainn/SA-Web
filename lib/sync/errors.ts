export const SYNC_ERROR_CODES = [
  "network",
  "auth",
  "session_revoked",
  "collection_mismatch",
  "quota_exceeded",
  "invalid_item",
  "server",
  "local_storage",
  "local_quota",
] as const;

export type SyncErrorCode = (typeof SYNC_ERROR_CODES)[number];

const MESSAGES: Record<SyncErrorCode, string> = {
  network: "You're offline. Changes are saved on this device and will sync when you reconnect.",
  auth: "Your session expired. Sign in again to keep syncing.",
  session_revoked: "Your session ended on this device. Sign in again to keep syncing.",
  collection_mismatch: "An item couldn't be saved because it conflicts with an existing item.",
  quota_exceeded: "Your storage is full. Remove some files to free up space.",
  invalid_item: "An item couldn't be saved because the server rejected it.",
  server: "Sync is temporarily unavailable. We'll keep retrying.",
  local_storage: "This device couldn't store your changes. Free up space and try again.",
  local_quota: "This device is out of storage space for Vault. Free up space or turn off offline access, then try again.",
};

export function syncErrorMessage(code: SyncErrorCode): string {
  return MESSAGES[code];
}

export class SyncError extends Error {
  readonly code: SyncErrorCode;
  readonly permanent: boolean;

  constructor(code: SyncErrorCode, permanent = isPermanentCode(code)) {
    super(MESSAGES[code]);
    this.name = "SyncError";
    this.code = code;
    this.permanent = permanent;
  }
}

export function isSessionEndedCode(code: SyncErrorCode | undefined): boolean {
  return code === "auth" || code === "session_revoked";
}

export function isQuotaError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) return false;
  const name = (error as { name?: unknown }).name;
  return name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED";
}

export function isSyncError(error: unknown): error is SyncError {
  return error instanceof SyncError;
}

function isPermanentCode(code: SyncErrorCode): boolean {
  return code === "collection_mismatch" || code === "quota_exceeded" || code === "invalid_item";
}

const INVALID_INPUT_CODES = new Set(["22023", "23514", "23502", "22P02", "22001", "22003", "23503", "P0001"]);
const AUTH_CODES = new Set(["42501", "PGRST301", "PGRST302", "PGRST303"]);
const NETWORK_MESSAGE = /fetch|network|load failed|timed? ?out|aborted|connection|offline/i;

type ErrorLike = { message?: unknown; code?: unknown; status?: unknown; name?: unknown };

export function classifySyncError(error: unknown): SyncError {
  if (error instanceof SyncError) return error;
  if (typeof error !== "object" || error === null) return new SyncError("network");

  const e = error as ErrorLike;
  const message = typeof e.message === "string" ? e.message : "";
  const code = typeof e.code === "string" ? e.code : "";
  const status = typeof e.status === "number" ? e.status : undefined;

  if (isQuotaError(error)) return new SyncError("local_quota");
  if (message.includes("VAULT_SESSION_REVOKED")) return new SyncError("session_revoked");
  if (message.includes("VAULT_COLLECTION_MISMATCH")) return new SyncError("collection_mismatch");
  if (message.includes("VAULT_QUOTA_EXCEEDED")) return new SyncError("quota_exceeded");
  if (message.includes("VAULT_NOT_AUTHENTICATED") || AUTH_CODES.has(code) || status === 401 || status === 403) {
    return new SyncError("auth");
  }
  if (message.includes("VAULT_") || INVALID_INPUT_CODES.has(code)) return new SyncError("invalid_item");
  if (status !== undefined && status >= 500) return new SyncError("server");
  if (error instanceof Error && !code) return new SyncError("network");
  if (!code && (status === undefined || status === 0) && (message === "" || NETWORK_MESSAGE.test(message))) {
    return new SyncError("network");
  }
  return new SyncError("server");
}
