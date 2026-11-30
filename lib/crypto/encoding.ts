import { VaultCryptoError } from "./errors";

const BASE64URL_RE = /^[A-Za-z0-9_-]*$/;
const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true });

export function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function fromBase64Url(str: string): Uint8Array<ArrayBuffer> {
  if (typeof str !== "string" || !BASE64URL_RE.test(str) || str.length % 4 === 1) {
    throw new VaultCryptoError("invalid_encoding");
  }
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new VaultCryptoError("invalid_encoding");
  }
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  if (toBase64Url(out) !== str) throw new VaultCryptoError("invalid_encoding");
  return out;
}

export function utf8Encode(str: string): Uint8Array<ArrayBuffer> {
  return encoder.encode(str);
}

export function utf8Decode(bytes: Uint8Array): string {
  try {
    return decoder.decode(bytes);
  } catch {
    throw new VaultCryptoError("invalid_encoding");
  }
}
