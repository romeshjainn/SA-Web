import { toBase64Url } from "./encoding";

const MAX_CHUNK = 65536;

export function randomBytes(n: number): Uint8Array<ArrayBuffer> {
  if (!Number.isSafeInteger(n) || n < 0) throw new RangeError("Invalid byte length.");
  const out = new Uint8Array(n);
  for (let i = 0; i < n; i += MAX_CHUNK) {
    crypto.getRandomValues(out.subarray(i, Math.min(i + MAX_CHUNK, n)));
  }
  return out;
}

export function randomToken(nBytes = 32): string {
  return toBase64Url(randomBytes(nBytes));
}

export function randomId(): string {
  return crypto.randomUUID();
}
