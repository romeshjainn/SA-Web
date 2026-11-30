import { decodeEnvelope, encodeEnvelope, IV_BYTES } from "./aead";
import { utf8Encode } from "./encoding";
import { VaultCryptoError } from "./errors";
import { randomBytes } from "./random";
import type { Envelope } from "./types";

const AES_KEY_USAGES: KeyUsage[] = ["encrypt", "decrypt", "wrapKey", "unwrapKey"];
const RECOVERY_INFO = "vault-recovery-v1";
const RECOVERY_KEY_BYTES = 32;
const RECOVERY_CHECKSUM_BYTES = 3;
const RECOVERY_TOTAL_BYTES = RECOVERY_KEY_BYTES + RECOVERY_CHECKSUM_BYTES;
const RECOVERY_CHARS = (RECOVERY_TOTAL_BYTES * 8) / 5;
const RECOVERY_GROUP = 4;
const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function gcm(iv: Uint8Array<ArrayBuffer>, aad: string): AesGcmParams {
  return { name: "AES-GCM", iv, additionalData: utf8Encode(aad), tagLength: 128 };
}

export async function generateVaultKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, AES_KEY_USAGES);
}

export async function wrapKey(key: CryptoKey, wrappingKey: CryptoKey, aad: string): Promise<Envelope> {
  const iv = randomBytes(IV_BYTES);
  const ct = new Uint8Array(await crypto.subtle.wrapKey("raw", key, wrappingKey, gcm(iv, aad)));
  return encodeEnvelope(iv, ct);
}

export async function unwrapKey(
  env: Envelope,
  wrappingKey: CryptoKey,
  aad: string,
  opts?: { extractable?: boolean },
): Promise<CryptoKey> {
  const { iv, ct } = decodeEnvelope(env);
  let key: CryptoKey;
  try {
    key = await crypto.subtle.unwrapKey(
      "raw",
      ct,
      wrappingKey,
      gcm(iv, aad),
      { name: "AES-GCM", length: 256 },
      opts?.extractable ?? false,
      AES_KEY_USAGES,
    );
  } catch {
    throw new VaultCryptoError("decrypt_failed");
  }
  if ((key.algorithm as AesKeyAlgorithm).length !== 256) throw new VaultCryptoError("invalid_key_material");
  return key;
}

function crc24(bytes: Uint8Array): number {
  let crc = 0xb704ce;
  for (const byte of bytes) {
    crc ^= byte << 16;
    for (let i = 0; i < 8; i++) {
      crc <<= 1;
      if (crc & 0x1000000) crc ^= 0x1864cfb;
    }
  }
  return crc & 0xffffff;
}

function base32Encode(bytes: Uint8Array): string {
  let out = "";
  let buffer = 0;
  let bits = 0;
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      out += CROCKFORD[(buffer >> bits) & 31];
    }
    buffer &= (1 << bits) - 1;
  }
  if (bits > 0) out += CROCKFORD[(buffer << (5 - bits)) & 31];
  return out;
}

function base32Decode(chars: string): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(Math.floor((chars.length * 5) / 8));
  let buffer = 0;
  let bits = 0;
  let index = 0;
  for (const char of chars) {
    const value = CROCKFORD.indexOf(char);
    if (value < 0) throw new VaultCryptoError("invalid_recovery_key");
    buffer = (buffer << 5) | value;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out[index++] = (buffer >> bits) & 0xff;
    }
    buffer &= (1 << bits) - 1;
  }
  return out;
}

function withChecksum(key: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(RECOVERY_TOTAL_BYTES);
  out.set(key, 0);
  const crc = crc24(key);
  out[RECOVERY_KEY_BYTES] = (crc >> 16) & 0xff;
  out[RECOVERY_KEY_BYTES + 1] = (crc >> 8) & 0xff;
  out[RECOVERY_KEY_BYTES + 2] = crc & 0xff;
  return out;
}

function formatRecoveryKey(bytes: Uint8Array): string {
  const payload = withChecksum(bytes);
  const encoded = base32Encode(payload);
  payload.fill(0);
  const groups: string[] = [];
  for (let i = 0; i < encoded.length; i += RECOVERY_GROUP) groups.push(encoded.slice(i, i + RECOVERY_GROUP));
  return groups.join("-");
}

export function generateRecoveryKey(): { display: string; bytes: Uint8Array } {
  const bytes = randomBytes(RECOVERY_KEY_BYTES);
  return { display: formatRecoveryKey(bytes), bytes };
}

export function parseRecoveryKey(display: string): Uint8Array {
  if (typeof display !== "string") throw new VaultCryptoError("invalid_recovery_key");
  const normalized = display
    .toUpperCase()
    .replace(/[\s\-_]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  if (normalized.length !== RECOVERY_CHARS) throw new VaultCryptoError("invalid_recovery_key");
  const payload = base32Decode(normalized);
  const key = payload.slice(0, RECOVERY_KEY_BYTES);
  const crc = crc24(key);
  const ok =
    payload[RECOVERY_KEY_BYTES] === ((crc >> 16) & 0xff) &&
    payload[RECOVERY_KEY_BYTES + 1] === ((crc >> 8) & 0xff) &&
    payload[RECOVERY_KEY_BYTES + 2] === (crc & 0xff);
  payload.fill(0);
  if (!ok) {
    key.fill(0);
    throw new VaultCryptoError("invalid_recovery_key");
  }
  return key;
}

export async function deriveRecoveryWrappingKey(bytes: Uint8Array): Promise<CryptoKey> {
  if (!(bytes instanceof Uint8Array) || bytes.length !== RECOVERY_KEY_BYTES) {
    throw new VaultCryptoError("invalid_key_material");
  }
  const ikm = new Uint8Array(bytes);
  try {
    const base = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveKey"]);
    return await crypto.subtle.deriveKey(
      { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: utf8Encode(RECOVERY_INFO) },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["wrapKey", "unwrapKey"],
    );
  } finally {
    ikm.fill(0);
  }
}
