import { argon2id } from "hash-wasm";
import { fromBase64Url, utf8Encode } from "./encoding";
import { VaultCryptoError } from "./errors";
import { randomToken } from "./random";
import type { KdfParams } from "./types";

export const KDF_LIMITS = {
  minMemoryKiB: 19 * 1024,
  maxMemoryKiB: 512 * 1024,
  minIterations: 2,
  maxIterations: 16,
  minParallelism: 1,
  maxParallelism: 8,
  minSaltBytes: 16,
  maxSaltBytes: 64,
} as const;

const KEY_BYTES = 32;

export function defaultKdfParams(): KdfParams {
  return {
    alg: "argon2id",
    v: 19,
    memoryKiB: 64 * 1024,
    iterations: 3,
    parallelism: 1,
    salt: randomToken(16),
  };
}

function inRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

export function assertKdfParams(params: unknown): asserts params is KdfParams {
  if (typeof params !== "object" || params === null) throw new VaultCryptoError("invalid_kdf_params");
  const p = params as Record<string, unknown>;
  const ok =
    p.alg === "argon2id" &&
    p.v === 19 &&
    inRange(p.memoryKiB, KDF_LIMITS.minMemoryKiB, KDF_LIMITS.maxMemoryKiB) &&
    inRange(p.iterations, KDF_LIMITS.minIterations, KDF_LIMITS.maxIterations) &&
    inRange(p.parallelism, KDF_LIMITS.minParallelism, KDF_LIMITS.maxParallelism) &&
    typeof p.salt === "string";
  if (!ok) throw new VaultCryptoError("invalid_kdf_params");
  let salt: Uint8Array;
  try {
    salt = fromBase64Url(p.salt as string);
  } catch {
    throw new VaultCryptoError("invalid_kdf_params");
  }
  if (salt.length < KDF_LIMITS.minSaltBytes || salt.length > KDF_LIMITS.maxSaltBytes) {
    throw new VaultCryptoError("invalid_kdf_params");
  }
}

export async function deriveMasterKey(password: string, params: KdfParams): Promise<CryptoKey> {
  assertKdfParams(params);
  if (typeof password !== "string" || password.length === 0) {
    throw new VaultCryptoError("invalid_key_material");
  }
  const passwordBytes = utf8Encode(password.normalize("NFKC"));
  const salt = fromBase64Url(params.salt);
  let raw: Uint8Array | undefined;
  let keyBytes: Uint8Array<ArrayBuffer> | undefined;
  try {
    raw = await argon2id({
      password: passwordBytes,
      salt,
      parallelism: params.parallelism,
      iterations: params.iterations,
      memorySize: params.memoryKiB,
      hashLength: KEY_BYTES,
      outputType: "binary",
    });
    keyBytes = new Uint8Array(raw);
    return await crypto.subtle.importKey("raw", keyBytes, { name: "AES-GCM" }, false, [
      "wrapKey",
      "unwrapKey",
    ]);
  } finally {
    passwordBytes.fill(0);
    raw?.fill(0);
    keyBytes?.fill(0);
  }
}
