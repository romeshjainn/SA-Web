import "server-only";
import { AppError } from "@/core/errors";

/** AppError that also carries response headers (retry-after, x-pv-reauth). */
export class AuthHttpError extends AppError {
  readonly headers: Record<string, string>;
  constructor(code: ConstructorParameters<typeof AppError>[0], message: string | undefined, headers: Record<string, string>) {
    super(code, message);
    this.headers = headers;
  }
}

/** Generic credential failure. Identical for unknown email and wrong key (no enumeration). */
export const invalidCredentials = () => new AppError("unauthorized", "Email or master password is incorrect.");
export const recoveryFailed = () => new AppError("unauthorized", "Recovery could not be completed.");
export const noSession = () => new AppError("unauthorized");
export const sessionExpired = () => new AppError("session_expired");
export const reauthRequired = () =>
  new AuthHttpError("forbidden", "Confirm your master password to continue.", { "x-pv-reauth": "required" });
export const rateLimited = (retryAfter: number) =>
  new AuthHttpError("rate_limited", undefined, { "retry-after": String(Math.max(1, Math.ceil(retryAfter))) });
export const reauthFailed = () => new AppError("unauthorized", "Master password is incorrect.");
