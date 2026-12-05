/** HKDF-SHA-256 key separation (CRYPTO_ARCHITECTURE.md §2). All derived keys are non-extractable. */
import { wipe } from "./encoding";
import { CryptoError } from "./errors";
import { subtle } from "./random";
import type { Bytes } from "./types";

export const HKDF_INFO = Object.freeze({
  auth: "pv/v1/auth",
  mpKek: "pv/v1/mp-kek",
  recoveryAuth: "pv/v1/recovery-auth",
  recoveryKek: "pv/v1/recovery-kek",
  itemWrap: "pv/v1/item-wrap",
  localStore: "pv/v1/local-store",
  searchIndex: "pv/v1/search-index",
  backup: "pv/v1/backup",
} as const);

export type HkdfInfo = (typeof HKDF_INFO)[keyof typeof HKDF_INFO];

const INFO_SET: ReadonlySet<string> = new Set(Object.values(HKDF_INFO));
const AES_USAGES: ReadonlySet<string> = new Set(["encrypt", "decrypt", "wrapKey", "unwrapKey"]);
export const ROOT_KEY_BYTES = 32;

let saltPromise: Promise<Bytes> | null = null;

/** Fixed HKDF salt SHA-256("pv/v1/hkdf-salt") (returns a copy). */
export async function hkdfSalt(): Promise<Bytes> {
  saltPromise ??= subtle()
    .digest("SHA-256", new TextEncoder().encode("pv/v1/hkdf-salt"))
    .then((b) => new Uint8Array(b));
  return (await saltPromise).slice();
}

function checkInfo(info: string): Bytes {
  if (!INFO_SET.has(info)) throw new CryptoError("invalid_input");
  return new TextEncoder().encode(info);
}

/**
 * Imports 32 uniformly random bytes (MRK, RK, VK) as a non-extractable HKDF base key.
 * CONSUMES `raw`: it is zero-filled after import, also on failure.
 */
export async function importRootKey(raw: Bytes): Promise<CryptoKey> {
  try {
    if (!(raw instanceof Uint8Array) || raw.length !== ROOT_KEY_BYTES) throw new CryptoError("invalid_input");
    return await subtle().importKey("raw", raw, "HKDF", false, ["deriveKey", "deriveBits"]);
  } finally {
    if (raw instanceof Uint8Array) wipe(raw);
  }
}

/** HKDF-SHA-256 output bytes (e.g. authKey). Caller wipes the result when done. */
export async function deriveBytes(baseKey: CryptoKey, info: HkdfInfo, length: number): Promise<Bytes> {
  if (!Number.isSafeInteger(length) || length < 16 || length > 64) throw new CryptoError("invalid_input");
  const params = { name: "HKDF", hash: "SHA-256", salt: await hkdfSalt(), info: checkInfo(info) };
  return new Uint8Array(await subtle().deriveBits(params, baseKey, length * 8));
}

/** Non-extractable AES-256-GCM key for one purpose. */
export async function deriveAesKey(baseKey: CryptoKey, info: HkdfInfo, usages: KeyUsage[]): Promise<CryptoKey> {
  if (!Array.isArray(usages) || usages.length === 0 || !usages.every((u) => AES_USAGES.has(u))) {
    throw new CryptoError("invalid_input");
  }
  const params = { name: "HKDF", hash: "SHA-256", salt: await hkdfSalt(), info: checkInfo(info) };
  return subtle().deriveKey(params, baseKey, { name: "AES-GCM", length: 256 }, false, usages);
}
