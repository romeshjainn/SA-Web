import { HTTP_STATUS, type AppErrorCode, type AppErrorShape } from "./types";

export type AppIssue = NonNullable<AppErrorShape["issues"]>[number];

/** Generic, safe, user-presentable default message per code. */
export const DEFAULT_MESSAGES: Record<AppErrorCode, string> = {
  validation: "Some fields are invalid.",
  unauthorized: "Please sign in to continue.",
  forbidden: "You do not have access to this.",
  not_found: "Not found.",
  conflict: "This changed elsewhere. Reload and try again.",
  rate_limited: "Too many attempts. Wait a moment and try again.",
  session_expired: "Your session has expired. Please sign in again.",
  vault_locked: "Your vault is locked.",
  decryption_failed: "This item could not be decrypted.",
  integrity_failed: "This item failed an integrity check.",
  offline: "You are offline.",
  network: "A network error occurred. Try again.",
  storage_quota: "Storage is full on this device.",
  payload_too_large: "The request is too large.",
  unsupported: "This request is not supported.",
  unsupported_media_type: "This content type is not supported.",
  internal: "Something went wrong.",
};

const RETRYABLE_BY_DEFAULT: ReadonlySet<AppErrorCode> = new Set(["rate_limited", "offline", "network"]);

export interface AppErrorOptions {
  issues?: AppIssue[];
  retryable?: boolean;
  /** Original error, kept server-side for redacted logging only; never serialised. */
  cause?: unknown;
}

/** Typed application error. `message` must be safe to show to users (no secrets, no values). */
export class AppError extends Error implements AppErrorShape {
  readonly code: AppErrorCode;
  readonly issues?: AppIssue[];
  readonly retryable: boolean;

  constructor(code: AppErrorCode, message?: string, options: AppErrorOptions = {}) {
    super(message ?? DEFAULT_MESSAGES[code], options.cause === undefined ? undefined : { cause: options.cause });
    this.name = "AppError";
    this.code = code;
    if (options.issues && options.issues.length > 0) this.issues = options.issues;
    this.retryable = options.retryable ?? RETRYABLE_BY_DEFAULT.has(code);
  }

  get status(): number {
    return HTTP_STATUS[this.code];
  }

  toJSON(): AppErrorShape {
    return {
      code: this.code,
      message: this.message,
      ...(this.issues ? { issues: this.issues } : {}),
      retryable: this.retryable,
    };
  }
}

export function isAppError(err: unknown): err is AppError {
  return err instanceof AppError;
}

/**
 * Normalises anything thrown into an AppError. Unknown errors become `internal` with a generic
 * message: the original message is never copied (it may contain secrets or input values).
 */
export function toAppError(err: unknown): AppError {
  if (isAppError(err)) return err;
  return new AppError("internal", DEFAULT_MESSAGES.internal, { cause: err });
}

/** JSON error Response for Route Handlers: `{ error: { code, message, issues? } }`, never cached. */
export function errorResponse(err: unknown): Response {
  const e = toAppError(err);
  const body = {
    error: { code: e.code, message: e.message, ...(e.issues ? { issues: e.issues } : {}) },
  };
  return new Response(JSON.stringify(body), {
    status: e.status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
