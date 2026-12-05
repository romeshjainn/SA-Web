/**
 * TEST-ONLY helpers. Not exported from '@/core/crypto'. enableWeakKdfForTests() throws unless
 * NODE_ENV === "test", and even when enabled, assertKdfAcceptable() keeps rejecting weak params.
 */
import { base64UrlEncode } from "./encoding";
import { KDF_SALT_BYTES, setWeakKdfAllowedForTests } from "./kdf";
import { randomBytes } from "./random";
import type { KdfParams } from "./types";

export function enableWeakKdfForTests(): void {
  setWeakKdfAllowedForTests(true);
}

export function disableWeakKdfForTests(): void {
  setWeakKdfAllowedForTests(false);
}

/** Fast Argon2id params (256 KiB, t=1) for tests. Rejected by the production floor. */
export function newTestKdfParams(): KdfParams {
  return { alg: "argon2id", v: 19, m: 256, t: 1, p: 1, salt: base64UrlEncode(randomBytes(KDF_SALT_BYTES)) };
}
