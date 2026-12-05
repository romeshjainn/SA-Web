import "server-only";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { AppError } from "@/core/errors";

/**
 * scrypt verifier of a client-derived 32-byte key (authKey / recoveryAuthKey), CRYPTO_ARCHITECTURE §8.
 * N = 2^15, r = 8, p = 1, 32-byte output, 16-byte per-user random salt.
 *
 * DoS control (THREAT_MODEL G-12): at most MAX_CONCURRENT derivations run at once; at most
 * MAX_QUEUED wait, beyond that callers get `rate_limited` instead of queueing unbounded work.
 * Callers must apply rate limits BEFORE calling this.
 */
export const SCRYPT_PARAMS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;
export const VERIFIER_BYTES = 32;
export const SALT_BYTES = 16;
const MAX_CONCURRENT = 4;
const MAX_QUEUED = 64;

let active = 0;
const waiting: (() => void)[] = [];

async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= MAX_CONCURRENT) {
    if (waiting.length >= MAX_QUEUED) throw new AppError("rate_limited");
    await new Promise<void>((resolve) => waiting.push(resolve));
  } else {
    active++;
  }
  try {
    return await fn();
  } finally {
    const next = waiting.shift();
    if (next) next();
    else active--;
  }
}

function rawScrypt(key: Uint8Array, salt: Uint8Array): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(key, salt, VERIFIER_BYTES, SCRYPT_PARAMS, (err, out) => (err ? reject(err) : resolve(out)));
  });
}

/** Mutable object so tests can spy on `verifier.derive` (e.g. "rate limit runs before scrypt"). */
export const verifier = {
  derive(key: Uint8Array, salt: Uint8Array): Promise<Buffer> {
    if (key.length !== 32 || salt.length !== SALT_BYTES) return Promise.reject(new Error("bad verifier input"));
    return withSlot(() => rawScrypt(key, salt));
  },
};

/** New verifier with a fresh random salt (sign-up, password change, recovery). */
export async function createVerifier(key: Uint8Array): Promise<{ hash: Buffer; salt: Buffer }> {
  const salt = randomBytes(SALT_BYTES);
  return { hash: await verifier.derive(key, salt), salt };
}

// Dummy material for unknown accounts: same scrypt cost, comparison can never succeed.
const DUMMY_SALT = randomBytes(SALT_BYTES);
const DUMMY_HASH = randomBytes(VERIFIER_BYTES);

/**
 * Constant-time check of `key` against a stored verifier. With `stored === undefined` (unknown
 * account) the same scrypt work runs against dummy material and the result is always false.
 */
export async function checkVerifier(
  key: Uint8Array,
  stored: { hash: Buffer; salt: Buffer } | undefined,
): Promise<boolean> {
  const salt = stored?.salt ?? DUMMY_SALT;
  const expected = stored?.hash ?? DUMMY_HASH;
  const actual = await verifier.derive(key, salt);
  const equal = expected.length === actual.length && timingSafeEqual(expected, actual);
  return stored !== undefined && equal;
}
