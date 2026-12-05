import "server-only";

/** Canonical unpadded base64url encode. */
export function toB64url(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64url");
}

/** Strict base64url decode: rejects anything that does not re-encode to the same string. */
export function fromB64url(value: string): Buffer | undefined {
  const buf = Buffer.from(value, "base64url");
  return buf.toString("base64url") === value ? buf : undefined;
}

/** Driver bytea (Uint8Array on PGlite, Buffer on pg) → Buffer. */
export function asBuffer(value: unknown): Buffer {
  if (value instanceof Uint8Array) return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  throw new TypeError("expected bytea");
}
