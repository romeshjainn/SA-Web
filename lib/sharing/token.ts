import { fromBase64Url, toBase64Url } from "@/lib/crypto/encoding";
import { VaultCryptoError } from "@/lib/crypto/errors";
import { randomBytes } from "@/lib/crypto/random";
import { SHARE_KEY_BYTES, SHARE_TOKEN_BYTES, SHARE_TOKEN_LENGTH } from "./constants";

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export function generateShareToken(): string {
  return toBase64Url(randomBytes(SHARE_TOKEN_BYTES));
}

export function isShareToken(value: unknown): value is string {
  if (typeof value !== "string" || value.length !== SHARE_TOKEN_LENGTH || !TOKEN_RE.test(value)) return false;
  try {
    return fromBase64Url(value).length === SHARE_TOKEN_BYTES;
  } catch {
    return false;
  }
}

export async function hashShareToken(token: string): Promise<string> {
  if (!isShareToken(token)) throw new VaultCryptoError("invalid_encoding");
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", fromBase64Url(token)));
  let hex = "";
  for (const b of digest) hex += b.toString(16).padStart(2, "0");
  return hex;
}

export type ShareKey = { key: CryptoKey; encoded: string };

export async function generateShareKey(): Promise<ShareKey> {
  const raw = randomBytes(SHARE_KEY_BYTES);
  try {
    const key = await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
    return { key, encoded: toBase64Url(raw) };
  } finally {
    raw.fill(0);
  }
}

export async function importShareKey(encoded: string): Promise<CryptoKey> {
  let raw: Uint8Array<ArrayBuffer>;
  try {
    raw = fromBase64Url(encoded);
  } catch {
    throw new VaultCryptoError("invalid_key_material");
  }
  if (raw.length !== SHARE_KEY_BYTES) throw new VaultCryptoError("invalid_key_material");
  try {
    return await crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["decrypt"]);
  } finally {
    raw.fill(0);
  }
}

export function buildShareUrl(siteUrl: string, token: string, encodedKey: string): string {
  const base = new URL(siteUrl);
  return `${base.origin}/s/${token}#k=${encodedKey}`;
}

export function parseShareFragment(hash: string): string | null {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  const value = params.get("k");
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value)) return null;
  return value;
}
