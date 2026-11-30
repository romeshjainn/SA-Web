import { fileAad, fileKeyAad } from "@/lib/crypto/aad";
import { decryptBytes, encryptBytes, IV_BYTES, sha256Hex } from "@/lib/crypto/aead";
import { generateVaultKey, unwrapKey, wrapKey } from "@/lib/crypto/keys";
import type { Envelope } from "@/lib/crypto/types";
import { IntegrityError, UploadError } from "./errors";
import { sniffBytes } from "./sniff";
import type { DecryptedAttachment } from "./types";

const GCM_TAG_BYTES = 16;
export const CIPHERTEXT_OVERHEAD = IV_BYTES + GCM_TAG_BYTES;

export function ciphertextSize(plaintextBytes: number): number {
  return plaintextBytes + CIPHERTEXT_OVERHEAD;
}

export type EncryptedAttachment = {
  ciphertext: Uint8Array<ArrayBuffer>;
  wrappedKey: Envelope;
  sha256: string;
};

export async function encryptAttachment(params: {
  bytes: Uint8Array;
  userId: string;
  attachmentId: string;
  vaultKey: CryptoKey;
}): Promise<EncryptedAttachment> {
  const { bytes, userId, attachmentId, vaultKey } = params;
  try {
    const fileKey = await generateVaultKey();
    const ciphertext = await encryptBytes(fileKey, bytes, fileAad(userId, attachmentId));
    const wrappedKey = await wrapKey(fileKey, vaultKey, fileKeyAad(userId, attachmentId));
    const sha256 = await sha256Hex(ciphertext);
    return { ciphertext, wrappedKey, sha256 };
  } catch {
    throw new UploadError("encrypt_failed");
  }
}

export async function verifyCiphertext(
  ciphertext: Uint8Array,
  expected: { sha256: string; sizeBytes: number },
): Promise<void> {
  if (ciphertext.length !== ciphertextSize(expected.sizeBytes)) throw new IntegrityError("size_mismatch");
  const actual = await sha256Hex(ciphertext);
  if (!timingSafeEqualHex(actual, expected.sha256.toLowerCase())) throw new IntegrityError("hash_mismatch");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function decryptAttachment(params: {
  ciphertext: Uint8Array;
  userId: string;
  attachmentId: string;
  wrappedKey: Envelope;
  vaultKey: CryptoKey;
}): Promise<DecryptedAttachment> {
  const { ciphertext, userId, attachmentId, wrappedKey, vaultKey } = params;
  let bytes: Uint8Array<ArrayBuffer>;
  try {
    const fileKey = await unwrapKey(wrappedKey, vaultKey, fileKeyAad(userId, attachmentId));
    bytes = await decryptBytes(fileKey, ciphertext, fileAad(userId, attachmentId));
  } catch {
    throw new IntegrityError("decrypt_failed");
  }
  const detected = sniffBytes(bytes.subarray(0, 256));
  if (!detected) {
    bytes.fill(0);
    throw new IntegrityError("content_mismatch");
  }
  return { bytes, mime: detected.mime, kind: detected.kind };
}
