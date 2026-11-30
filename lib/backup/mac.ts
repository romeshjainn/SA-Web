import { fromBase64Url, toBase64Url, utf8Encode } from "@/lib/crypto/encoding";
import { BackupError } from "./errors";

export const BACKUP_MAC_INFO = "vault-backup-mac-v1";

export async function deriveBackupMacKey(vaultKey: CryptoKey): Promise<CryptoKey> {
  if (!vaultKey.extractable) throw new BackupError("vault_key_not_extractable");
  let raw: Uint8Array<ArrayBuffer>;
  try {
    raw = new Uint8Array(await crypto.subtle.exportKey("raw", vaultKey));
  } catch {
    throw new BackupError("vault_key_not_extractable");
  }
  try {
    const base = await crypto.subtle.importKey("raw", raw, "HKDF", false, ["deriveKey"]);
    return await crypto.subtle.deriveKey(
      { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: utf8Encode(BACKUP_MAC_INFO) },
      base,
      { name: "HMAC", hash: "SHA-256", length: 256 },
      false,
      ["sign", "verify"],
    );
  } finally {
    raw.fill(0);
  }
}

export async function signBackupBody(macKey: CryptoKey, canonicalBody: string): Promise<string> {
  const mac = await crypto.subtle.sign("HMAC", macKey, utf8Encode(canonicalBody));
  return toBase64Url(new Uint8Array(mac));
}

export async function verifyBackupBody(macKey: CryptoKey, canonicalBody: string, mac: string): Promise<boolean> {
  let macBytes: Uint8Array<ArrayBuffer>;
  try {
    macBytes = fromBase64Url(mac);
  } catch {
    return false;
  }
  if (macBytes.length !== 32) return false;
  return crypto.subtle.verify("HMAC", macKey, macBytes, utf8Encode(canonicalBody));
}
