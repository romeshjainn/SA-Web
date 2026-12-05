/** CSPRNG access (crypto.getRandomValues / randomUUID). Never Math.random. */
import { CryptoError } from "./errors";
import type { Bytes } from "./types";

const MAX_CHUNK = 65536; // getRandomValues quota per call
const MAX_BYTES = 1 << 24;

/** The platform Web Crypto object; throws if the environment lacks it (fail closed). */
export function webCrypto(): Crypto {
  const c = globalThis.crypto;
  if (!c || typeof c.getRandomValues !== "function" || !c.subtle) throw new CryptoError("unsupported_environment");
  return c;
}

export function subtle(): SubtleCrypto {
  return webCrypto().subtle;
}

export function randomBytes(n: number): Bytes {
  if (!Number.isSafeInteger(n) || n < 0 || n > MAX_BYTES) throw new CryptoError("invalid_input");
  const c = webCrypto();
  const out = new Uint8Array(n);
  for (let off = 0; off < n; off += MAX_CHUNK) c.getRandomValues(out.subarray(off, Math.min(n, off + MAX_CHUNK)));
  return out;
}

/** RFC 4122 version-4 UUID (lowercase). */
export function randomId(): string {
  return webCrypto().randomUUID();
}
