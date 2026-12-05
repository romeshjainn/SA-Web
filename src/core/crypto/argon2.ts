/**
 * Thin Argon2id wrapper over hash-wasm (v=0x13, 32-byte output). No parameter validation here:
 * callers (kdf.ts, kdf-worker.ts) validate first. Shared by the main-thread and worker paths.
 */
import { argon2id } from "hash-wasm";
import { wipe } from "./encoding";
import type { Bytes } from "./types";

export const MRK_BYTES = 32;

export interface Argon2Cost {
  /** Memory in KiB. */
  m: number;
  t: number;
  p: number;
}

export async function runArgon2id(password: Uint8Array, salt: Uint8Array, cost: Argon2Cost): Promise<Bytes> {
  const raw = await argon2id({
    password,
    salt,
    iterations: cost.t,
    parallelism: cost.p,
    memorySize: cost.m,
    hashLength: MRK_BYTES,
    outputType: "binary",
  });
  const out = new Uint8Array(raw);
  wipe(raw);
  return out;
}
