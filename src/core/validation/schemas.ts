import { z } from "zod";

/**
 * The single UUID definition: canonical hyphenated 8-4-4-4-12 hex, case-insensitive, any
 * version/variant (what PostgreSQL's `uuid` type accepts in canonical form). Use `isUuid` for
 * non-zod checks so every layer agrees.
 */
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const uuidSchema = z.string().regex(UUID_RE);

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** ISO 8601 calendar date `YYYY-MM-DD` (validated as a real date). */
export const isoDateSchema = z.iso.date();

/** Trimmed, non-empty string with a maximum length (in UTF-16 code units, after trimming). */
export function nonEmptyTrimmed(maxLength: number) {
  return z.string().trim().min(1).max(maxLength);
}

/** Unpadded base64url string (RFC 4648 §5 alphabet). Padding (`=`) is rejected. */
export const base64urlSchema = z.base64url();

/**
 * Money amount as a decimal string (never a float): optional leading "-", up to 15 integer digits
 * without leading zeros, up to 4 fraction digits. e.g. "0", "12.5", "-1999.99".
 */
export const moneyAmountSchema = z.string().regex(/^-?(?:0|[1-9]\d{0,14})(?:\.\d{1,4})?$/);
