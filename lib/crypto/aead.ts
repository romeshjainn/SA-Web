import { fromBase64Url, toBase64Url, utf8Decode, utf8Encode } from "./encoding";
import { VaultCryptoError } from "./errors";
import { randomBytes } from "./random";
import type { Envelope } from "./types";

export const IV_BYTES = 12;
const TAG_BYTES = 16;

function gcmParams(iv: Uint8Array<ArrayBuffer>, aad: string): AesGcmParams {
  return { name: "AES-GCM", iv, additionalData: utf8Encode(aad), tagLength: TAG_BYTES * 8 };
}

function copy(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  return new Uint8Array(bytes);
}

export function isEnvelope(value: unknown): value is Envelope {
  if (typeof value !== "object" || value === null) return false;
  const env = value as Record<string, unknown>;
  return env.v === 1 && typeof env.iv === "string" && typeof env.ct === "string";
}

export function decodeEnvelope(env: unknown): { iv: Uint8Array<ArrayBuffer>; ct: Uint8Array<ArrayBuffer> } {
  if (!isEnvelope(env)) throw new VaultCryptoError("invalid_envelope");
  let iv: Uint8Array<ArrayBuffer>;
  let ct: Uint8Array<ArrayBuffer>;
  try {
    iv = fromBase64Url(env.iv);
    ct = fromBase64Url(env.ct);
  } catch {
    throw new VaultCryptoError("invalid_envelope");
  }
  if (iv.length !== IV_BYTES || ct.length < TAG_BYTES) throw new VaultCryptoError("invalid_envelope");
  return { iv, ct };
}

export function encodeEnvelope(iv: Uint8Array, ct: Uint8Array): Envelope {
  return { v: 1, iv: toBase64Url(iv), ct: toBase64Url(ct) };
}

export async function encryptRaw(key: CryptoKey, plaintext: Uint8Array, aad: string) {
  const iv = randomBytes(IV_BYTES);
  const ct = new Uint8Array(await crypto.subtle.encrypt(gcmParams(iv, aad), key, copy(plaintext)));
  return { iv, ct };
}

export async function decryptRaw(
  key: CryptoKey,
  iv: Uint8Array<ArrayBuffer>,
  ct: Uint8Array<ArrayBuffer>,
  aad: string,
): Promise<Uint8Array<ArrayBuffer>> {
  try {
    return new Uint8Array(await crypto.subtle.decrypt(gcmParams(iv, aad), key, ct));
  } catch {
    throw new VaultCryptoError("decrypt_failed");
  }
}

export async function encryptJson(key: CryptoKey, value: unknown, aad: string): Promise<Envelope> {
  const json = JSON.stringify(value);
  if (json === undefined) throw new TypeError("Value is not JSON-serializable.");
  const plaintext = utf8Encode(json);
  try {
    const { iv, ct } = await encryptRaw(key, plaintext, aad);
    return encodeEnvelope(iv, ct);
  } finally {
    plaintext.fill(0);
  }
}

export async function decryptJson<T>(key: CryptoKey, env: Envelope, aad: string): Promise<T> {
  const { iv, ct } = decodeEnvelope(env);
  const plaintext = await decryptRaw(key, iv, ct, aad);
  try {
    return JSON.parse(utf8Decode(plaintext)) as T;
  } catch {
    throw new VaultCryptoError("decrypt_failed");
  } finally {
    plaintext.fill(0);
  }
}

export async function encryptBytes(key: CryptoKey, bytes: Uint8Array, aad: string): Promise<Uint8Array<ArrayBuffer>> {
  const { iv, ct } = await encryptRaw(key, bytes, aad);
  const out = new Uint8Array(IV_BYTES + ct.length);
  out.set(iv, 0);
  out.set(ct, IV_BYTES);
  return out;
}

export async function decryptBytes(key: CryptoKey, data: Uint8Array, aad: string): Promise<Uint8Array<ArrayBuffer>> {
  if (!(data instanceof Uint8Array) || data.length < IV_BYTES + TAG_BYTES) {
    throw new VaultCryptoError("invalid_envelope");
  }
  const iv = data.slice(0, IV_BYTES);
  const ct = data.slice(IV_BYTES);
  return decryptRaw(key, iv, ct, aad);
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", copy(bytes)));
  let hex = "";
  for (const b of digest) hex += b.toString(16).padStart(2, "0");
  return hex;
}
