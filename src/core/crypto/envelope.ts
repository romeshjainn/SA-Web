/** Versioned envelope { v:1, alg:"A256GCM", iv, ct } — strict parsing, unknown versions fail closed. */
import { base64UrlDecode, base64UrlEncode } from "./encoding";
import { CryptoError } from "./errors";
import type { Bytes, Envelope } from "./types";

export const ENVELOPE_VERSION = 1;
export const ENVELOPE_ALG = "A256GCM";
export const IV_BYTES = 12;
export const TAG_BYTES = 16;
/** Upper bound on any single ciphertext accepted for decryption (larger blobs are chunked). */
export const MAX_CIPHERTEXT_BYTES = 32 * 1024 * 1024 + TAG_BYTES;

const KEYS = ["alg", "ct", "iv", "v"];

export function encodeEnvelope(iv: Uint8Array, ct: Uint8Array): Envelope {
  return { v: ENVELOPE_VERSION, alg: ENVELOPE_ALG, iv: base64UrlEncode(iv), ct: base64UrlEncode(ct) };
}

/** Validates shape and sizes; any problem → CryptoError("decryption_failed"). */
export function decodeEnvelope(value: unknown, maxCtBytes = MAX_CIPHERTEXT_BYTES): { iv: Bytes; ct: Bytes } {
  try {
    if (typeof value !== "object" || value === null || Array.isArray(value)) throw new Error();
    const e = value as Record<string, unknown>;
    const keys = Object.keys(e).sort();
    if (keys.length !== KEYS.length || keys.some((k, i) => k !== KEYS[i])) throw new Error();
    if (e.v !== ENVELOPE_VERSION || e.alg !== ENVELOPE_ALG) throw new Error();
    if (typeof e.iv !== "string" || typeof e.ct !== "string") throw new Error();
    // Bound the work before decoding (base64url: 4 chars per 3 bytes).
    if (e.ct.length > Math.ceil((maxCtBytes * 4) / 3)) throw new Error();
    const iv = base64UrlDecode(e.iv);
    const ct = base64UrlDecode(e.ct);
    if (iv.length !== IV_BYTES || ct.length < TAG_BYTES || ct.length > maxCtBytes) throw new Error();
    return { iv, ct };
  } catch {
    throw new CryptoError("decryption_failed");
  }
}
