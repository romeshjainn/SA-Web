/**
 * Typed error model. Messages must never contain secrets, plaintext vault data or keys:
 * `message` is a safe, user-presentable sentence.
 */
export type AppErrorCode =
  | "validation"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "session_expired"
  | "vault_locked"
  | "decryption_failed"
  | "integrity_failed"
  | "offline"
  | "network"
  | "storage_quota"
  | "payload_too_large"
  | "unsupported"
  | "unsupported_media_type"
  | "internal";

export interface AppErrorShape {
  code: AppErrorCode;
  message: string;
  /** Field-level validation issues (paths + safe messages only, never values). */
  issues?: { path: string; message: string }[];
  /** Whether retrying the same operation may succeed. */
  retryable?: boolean;
}

/** HTTP status for each code (Route Handlers). */
export const HTTP_STATUS: Record<AppErrorCode, number> = {
  validation: 400,
  unauthorized: 401,
  session_expired: 401,
  forbidden: 403,
  vault_locked: 423,
  not_found: 404,
  conflict: 409,
  rate_limited: 429,
  decryption_failed: 400,
  integrity_failed: 400,
  offline: 503,
  network: 503,
  storage_quota: 507,
  payload_too_large: 413,
  unsupported: 400,
  unsupported_media_type: 415,
  internal: 500,
};
