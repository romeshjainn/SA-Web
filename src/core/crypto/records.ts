/**
 * Record encryption: a fresh DEK per write encrypts the JSON body; the DEK is wrapped by the
 * item-wrap key. Both use the same AAD (record context incl. revision).
 */
import { buildAad } from "./aad";
import { open, seal, unwrapKeyEnvelope, wrapKeyEnvelope } from "./aead";
import { TAG_BYTES } from "./envelope";
import { utf8Decode, utf8Encode, wipe } from "./encoding";
import { CryptoError } from "./errors";
import { subtle } from "./random";
import type { Bytes, RecordAadFields, RecordCiphertext, VaultKeyring } from "./types";

export const MAX_RECORD_PLAINTEXT_BYTES = 1024 * 1024;

export async function encryptRecord(input: {
  keyring: VaultKeyring;
  ctx: RecordAadFields;
  plaintext: unknown;
}): Promise<RecordCiphertext> {
  const aad = buildAad(input.ctx);
  const iwk = input.keyring.subkey("item-wrap");
  let json: string | undefined;
  try {
    json = JSON.stringify(input.plaintext);
  } catch {
    throw new CryptoError("invalid_input");
  }
  if (typeof json !== "string") throw new CryptoError("invalid_input");
  const bytes = utf8Encode(json);
  try {
    if (bytes.length > MAX_RECORD_PLAINTEXT_BYTES) throw new CryptoError("payload_too_large");
    const dek = await subtle().generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
    const body = await seal(dek, bytes, aad);
    const wrapped = await wrapKeyEnvelope(dek, iwk, aad);
    return { v: 1, dek: wrapped, body };
  } finally {
    wipe(bytes);
  }
}

function checkShape(value: unknown): { dek: unknown; body: unknown } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new CryptoError("decryption_failed");
  const r = value as Record<string, unknown>;
  const keys = Object.keys(r).sort();
  if (r.v !== 1 || keys.length !== 3 || keys[0] !== "body" || keys[1] !== "dek" || keys[2] !== "v") {
    throw new CryptoError("decryption_failed");
  }
  return { dek: r.dek, body: r.body };
}

export async function decryptRecord(input: {
  keyring: VaultKeyring;
  ctx: RecordAadFields;
  ciphertext: unknown;
}): Promise<unknown> {
  const iwk = input.keyring.subkey("item-wrap"); // throws "locked" first
  const aad = buildAad(input.ctx);
  const { dek: wrapped, body } = checkShape(input.ciphertext);
  const dek = await unwrapKeyEnvelope(wrapped, iwk, aad, { algorithm: "AES-GCM", extractable: false, usages: ["decrypt"] });
  let bytes: Bytes | null = null;
  try {
    bytes = await open(dek, body, aad, MAX_RECORD_PLAINTEXT_BYTES + TAG_BYTES);
    return JSON.parse(utf8Decode(bytes)) as unknown;
  } catch {
    throw new CryptoError("decryption_failed");
  } finally {
    wipe(bytes);
  }
}
