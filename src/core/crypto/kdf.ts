/**
 * Password KDF: Argon2id with per-account params, a floor that refuses server downgrades (G-01),
 * and an email-bound effective salt so a server cannot make accounts share a salt.
 */
import { runArgon2id, type Argon2Cost, MRK_BYTES } from "./argon2";
import { base64UrlDecode, base64UrlEncode, concatBytes, utf8Encode, wipe } from "./encoding";
import { CryptoError } from "./errors";
import { randomBytes, subtle } from "./random";
import type { Bytes, KdfParams } from "./types";

export const KDF_SALT_BYTES = 16;

/** Default for new accounts and password changes (ADR-0004). */
export const DEFAULT_KDF = Object.freeze({ alg: "argon2id", v: 19, m: 65536, t: 3, p: 1 } as const);

/** Refuse to derive below this (46 MiB, t=2, 1..4 lanes). */
export const KDF_FLOOR = Object.freeze({ mMin: 47104, tMin: 2, pMin: 1, pMax: 4 });

/** Refuse absurd values (memory/CPU exhaustion by a malicious server). */
export const KDF_CEILING = Object.freeze({ mMax: 1048576, tMax: 32 });

/** Test-only floor, reachable solely through enableWeakKdfForTests() under NODE_ENV=test. */
const TEST_FLOOR = Object.freeze({ mMin: 64, tMin: 1, pMin: 1, pMax: 4 });

let weakKdfAllowed = false;

/** @internal Use '@/core/crypto/testing'. Throws unless NODE_ENV is "test" (inlined by Next.js builds). */
export function setWeakKdfAllowedForTests(allowed: boolean): void {
  if (allowed && process.env.NODE_ENV !== "test") throw new CryptoError("unsupported_environment");
  weakKdfAllowed = allowed;
}

type Floor = { mMin: number; tMin: number; pMin: number; pMax: number };

function isInt(v: unknown): v is number {
  return typeof v === "number" && Number.isSafeInteger(v);
}

function checkCost(cost: { m: unknown; t: unknown; p: unknown }, floor: Floor): Argon2Cost {
  const { m, t, p } = cost;
  if (!isInt(m) || !isInt(t) || !isInt(p)) throw new CryptoError("kdf_rejected");
  if (p < floor.pMin || p > floor.pMax) throw new CryptoError("kdf_rejected");
  if (t < floor.tMin || t > KDF_CEILING.tMax) throw new CryptoError("kdf_rejected");
  if (m < floor.mMin || m < 8 * p || m > KDF_CEILING.mMax) throw new CryptoError("kdf_rejected");
  return { m, t, p };
}

function checkParams(params: unknown, floor: Floor): { cost: Argon2Cost; salt: Bytes } {
  if (typeof params !== "object" || params === null || Array.isArray(params)) throw new CryptoError("kdf_rejected");
  const k = params as Record<string, unknown>;
  if (k.alg !== "argon2id" || k.v !== 19) throw new CryptoError("kdf_rejected");
  const cost = checkCost({ m: k.m, t: k.t, p: k.p }, floor);
  let salt: Bytes;
  try {
    salt = base64UrlDecode(k.salt as string);
  } catch {
    throw new CryptoError("kdf_rejected");
  }
  if (salt.length !== KDF_SALT_BYTES) throw new CryptoError("kdf_rejected");
  return { cost, salt };
}

/** Production check (always the real floor). Throws CryptoError("kdf_rejected"). */
export function assertKdfAcceptable(params: unknown): asserts params is KdfParams {
  checkParams(params, KDF_FLOOR);
}

/** Production check on bare cost values (used by the worker). */
export function assertKdfCostAcceptable(cost: { m: unknown; t: unknown; p: unknown }): Argon2Cost {
  return checkCost(cost, KDF_FLOOR);
}

/** Check applied before every derivation: the production floor unless the test override is on. */
export function assertKdfForDerivation(params: unknown): asserts params is KdfParams {
  checkParams(params, weakKdfAllowed ? TEST_FLOOR : KDF_FLOOR);
}

export function newKdfParams(): KdfParams {
  return { ...DEFAULT_KDF, salt: base64UrlEncode(randomBytes(KDF_SALT_BYTES)) };
}

/** True when stored params are weaker than the current default (re-derive and re-wrap on unlock). */
export function kdfNeedsUpgrade(params: KdfParams): boolean {
  return params.m < DEFAULT_KDF.m || params.t < DEFAULT_KDF.t;
}

/** trim → NFKC → lowercase. Must be identical on every client (it feeds the effective salt). */
export function normaliseEmail(email: string): string {
  if (typeof email !== "string") throw new CryptoError("invalid_input");
  const n = email.trim().normalize("NFKC").toLowerCase();
  if (n.length === 0 || n.length > 320 || !n.isWellFormed()) throw new CryptoError("invalid_input");
  return n;
}

/** NFKC-normalised UTF-8 bytes of the password. Caller wipes the result after use. */
export function normalisePassword(password: string): Bytes {
  if (typeof password !== "string" || password.length === 0 || password.length > 4096 || !password.isWellFormed()) {
    throw new CryptoError("invalid_input");
  }
  return utf8Encode(password.normalize("NFKC"));
}

/** SHA-256( UTF-8("pv/v1/salt|" + normaliseEmail(email) + "|") || storedSalt[16] ). */
export async function effectiveSalt(kdf: KdfParams, email: string): Promise<Bytes> {
  const stored = base64UrlDecode(kdf.salt);
  if (stored.length !== KDF_SALT_BYTES) throw new CryptoError("kdf_rejected");
  const input = concatBytes(utf8Encode(`pv/v1/salt|${normaliseEmail(email)}|`), stored);
  return new Uint8Array(await subtle().digest("SHA-256", input));
}

/**
 * Argon2id on the main thread → 32-byte master root key (caller must import with importRootKey,
 * which wipes it). Does not modify `passwordUtf8`; the caller wipes it.
 */
export async function deriveMasterRootKey(passwordUtf8: Bytes, kdf: KdfParams, email: string): Promise<Bytes> {
  assertKdfForDerivation(kdf);
  if (!(passwordUtf8 instanceof Uint8Array) || passwordUtf8.length === 0) throw new CryptoError("invalid_input");
  const salt = await effectiveSalt(kdf, email);
  try {
    const out = await runArgon2id(passwordUtf8, salt, { m: kdf.m, t: kdf.t, p: kdf.p });
    if (out.length !== MRK_BYTES) throw new CryptoError("kdf_failed");
    return out;
  } catch (e) {
    if (e instanceof CryptoError) throw e;
    throw new CryptoError("kdf_failed");
  } finally {
    wipe(salt);
  }
}
