import { utf8Encode } from "@/lib/crypto/encoding";

const VAULT_KEY_USAGES: KeyUsage[] = ["encrypt", "decrypt", "wrapKey", "unwrapKey"];

export type VaultKeyMaterial = { vaultKey: CryptoKey; hkdfBase: CryptoKey };

export async function splitVaultKey(extractableVaultKey: CryptoKey): Promise<VaultKeyMaterial> {
  const raw = new Uint8Array(await crypto.subtle.exportKey("raw", extractableVaultKey));
  try {
    const [vaultKey, hkdfBase] = await Promise.all([
      crypto.subtle.importKey("raw", raw, { name: "AES-GCM", length: 256 }, false, VAULT_KEY_USAGES),
      crypto.subtle.importKey("raw", raw, "HKDF", false, ["deriveKey", "deriveBits"]),
    ]);
    return { vaultKey, hkdfBase };
  } finally {
    raw.fill(0);
  }
}

export async function deriveVaultSubkey(
  hkdfBase: CryptoKey,
  info: string,
  algorithm: AesKeyGenParams | HmacImportParams,
  usages: KeyUsage[],
): Promise<CryptoKey> {
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new Uint8Array(0), info: utf8Encode(info) },
    hkdfBase,
    algorithm,
    false,
    usages,
  );
}
