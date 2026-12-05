/**
 * AES-256-GCM with a fresh random 96-bit IV on every call (no caller-supplied IVs) and a mandatory,
 * non-empty AAD. Key wrapping uses the same envelope (wrapKey/unwrapKey keep raw keys inside Web Crypto).
 */
import { decodeEnvelope, encodeEnvelope, IV_BYTES, MAX_CIPHERTEXT_BYTES, TAG_BYTES } from "./envelope";
import { CryptoError } from "./errors";
import { randomBytes, subtle } from "./random";
import type { Bytes, Envelope } from "./types";

export const MAX_SEAL_BYTES = MAX_CIPHERTEXT_BYTES - TAG_BYTES;

function checkKey(key: CryptoKey, usage: KeyUsage): void {
  const alg = key?.algorithm as AesKeyAlgorithm | undefined;
  if (!alg || alg.name !== "AES-GCM" || alg.length !== 256 || !key.usages.includes(usage)) {
    throw new CryptoError("invalid_input");
  }
}

function checkAad(aad: Uint8Array): void {
  if (!(aad instanceof Uint8Array) || aad.length === 0) throw new CryptoError("invalid_input");
}

function gcm(iv: Bytes, aad: Bytes): AesGcmParams {
  return { name: "AES-GCM", iv, additionalData: aad, tagLength: TAG_BYTES * 8 };
}

export async function seal(key: CryptoKey, plaintext: Bytes, aad: Bytes): Promise<Envelope> {
  checkKey(key, "encrypt");
  checkAad(aad);
  if (!(plaintext instanceof Uint8Array)) throw new CryptoError("invalid_input");
  if (plaintext.length > MAX_SEAL_BYTES) throw new CryptoError("payload_too_large");
  const iv = randomBytes(IV_BYTES);
  const ct = new Uint8Array(await subtle().encrypt(gcm(iv, aad), key, plaintext));
  return encodeEnvelope(iv, ct);
}

/** Any failure (malformed envelope, wrong key/AAD, tampering) → CryptoError("decryption_failed"). */
export async function open(key: CryptoKey, envelope: unknown, aad: Bytes, maxCtBytes = MAX_CIPHERTEXT_BYTES): Promise<Bytes> {
  try {
    checkKey(key, "decrypt");
    checkAad(aad);
    const { iv, ct } = decodeEnvelope(envelope, maxCtBytes);
    return new Uint8Array(await subtle().decrypt(gcm(iv, aad), key, ct));
  } catch {
    throw new CryptoError("decryption_failed");
  }
}

/** Encrypts `keyToWrap`'s raw bytes under `kek` without exposing them to JS. */
export async function wrapKeyEnvelope(keyToWrap: CryptoKey, kek: CryptoKey, aad: Bytes): Promise<Envelope> {
  checkKey(kek, "wrapKey");
  checkAad(aad);
  const iv = randomBytes(IV_BYTES);
  const ct = new Uint8Array(await subtle().wrapKey("raw", keyToWrap, kek, gcm(iv, aad)));
  return encodeEnvelope(iv, ct);
}

export type UnwrapTarget =
  | { algorithm: "HKDF"; extractable: false; usages: KeyUsage[] }
  | { algorithm: "AES-GCM"; extractable: boolean; usages: KeyUsage[] };

/** Decrypts a wrapped 32-byte key directly into a CryptoKey. Failure → "decryption_failed". */
export async function unwrapKeyEnvelope(envelope: unknown, kek: CryptoKey, aad: Bytes, target: UnwrapTarget): Promise<CryptoKey> {
  try {
    checkKey(kek, "unwrapKey");
    checkAad(aad);
    const { iv, ct } = decodeEnvelope(envelope, 32 + TAG_BYTES);
    if (ct.length !== 32 + TAG_BYTES) throw new Error();
    const alg = target.algorithm === "HKDF" ? "HKDF" : { name: "AES-GCM", length: 256 };
    return await subtle().unwrapKey("raw", ct, kek, gcm(iv, aad), alg, target.extractable, target.usages);
  } catch {
    throw new CryptoError("decryption_failed");
  }
}
