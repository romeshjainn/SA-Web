/**
 * Account key material (CRYPTO_ARCHITECTURE.md §2, AUTH_DESIGN.md §2). The vault key is generated
 * inside Web Crypto and only ever leaves it wrapped; raw VK bytes never enter the JS heap.
 */
import { buildVaultKeyWrapAad } from "./aad";
import { unwrapKeyEnvelope, wrapKeyEnvelope } from "./aead";
import { base64UrlEncode, wipe } from "./encoding";
import { CryptoError } from "./errors";
import { deriveAesKey, deriveBytes, HKDF_INFO, importRootKey } from "./hkdf";
import { assertKdfForDerivation, deriveMasterRootKey, newKdfParams, normalisePassword } from "./kdf";
import { createKeyringFromVaultKey } from "./keyring";
import { randomBytes, randomId, subtle } from "./random";
import { encodeRecoveryKey, parseRecoveryKey, RECOVERY_KEY_BYTES } from "./recovery-key";
import type { Bytes, Envelope, KdfParams, KdfRunner, Kek, VaultKeyring, WrapKind } from "./types";

export const INITIAL_KEY_VERSION = 1;
const AUTH_KEY_BYTES = 32;
const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const KEK_USAGES: KeyUsage[] = ["wrapKey", "unwrapKey"];

export interface WrapBinding {
  userId: string;
  keyVersion: number;
}

export interface AccountKeyMaterial {
  /** Client-generated UUIDv4 (bound into the wrap AAD); the server must enforce uniqueness. */
  userId: string;
  keyVersion: number;
  kdf: KdfParams;
  /** base64url(32 B) — sent to the server for login; never a vault key. */
  authKey: string;
  /** base64url(32 B) — sent to the server only for recovery. */
  recoveryAuthKey: string;
  /** Display string, shown once; never stored by the app. */
  recoveryKey: string;
  wrapMP: Envelope;
  wrapRK: Envelope;
  keyring: VaultKeyring;
}

function checkUserId(userId: string): string {
  if (typeof userId !== "string" || !UUID_V4.test(userId)) throw new CryptoError("invalid_input");
  return userId;
}

function wrapAad(kind: WrapKind, b: WrapBinding): Bytes {
  return buildVaultKeyWrapAad(kind, checkUserId(b.userId), b.keyVersion);
}

function checkKek(kek: Kek): void {
  if (!kek || (kek.kind !== "mp" && kek.kind !== "rk") || !kek.key) throw new CryptoError("invalid_input");
}

async function passwordMaterial(
  email: string,
  password: string,
  kdf: KdfParams,
  runner: KdfRunner,
): Promise<{ authKey: string; mpKek: Kek }> {
  assertKdfForDerivation(kdf); // independent of the runner: a server downgrade is always refused
  const pw = normalisePassword(password);
  let mrkRaw: Bytes;
  try {
    mrkRaw = await runner(pw, kdf, email);
  } catch (e) {
    if (e instanceof CryptoError) throw e;
    throw new CryptoError("kdf_failed");
  } finally {
    wipe(pw);
  }
  if (!(mrkRaw instanceof Uint8Array) || mrkRaw.length !== 32) {
    if (mrkRaw instanceof Uint8Array) wipe(mrkRaw);
    throw new CryptoError("kdf_failed");
  }
  const mrk = await importRootKey(mrkRaw); // wipes mrkRaw
  const authBytes = await deriveBytes(mrk, HKDF_INFO.auth, AUTH_KEY_BYTES);
  const authKey = base64UrlEncode(authBytes);
  wipe(authBytes);
  const key = await deriveAesKey(mrk, HKDF_INFO.mpKek, KEK_USAGES);
  return { authKey, mpKek: Object.freeze({ kind: "mp", key }) };
}

/** Consumes (wipes) `rkRaw`. */
async function recoveryMaterialFromBytes(rkRaw: Bytes): Promise<{ recoveryAuthKey: string; rkKek: Kek }> {
  const rk = await importRootKey(rkRaw);
  const authBytes = await deriveBytes(rk, HKDF_INFO.recoveryAuth, AUTH_KEY_BYTES);
  const recoveryAuthKey = base64UrlEncode(authBytes);
  wipe(authBytes);
  const key = await deriveAesKey(rk, HKDF_INFO.recoveryKek, KEK_USAGES);
  return { recoveryAuthKey, rkKek: Object.freeze({ kind: "rk", key }) };
}

async function newRecoveryKey(): Promise<{ recoveryKey: string; recoveryAuthKey: string; rkKek: Kek }> {
  const rkRaw = randomBytes(RECOVERY_KEY_BYTES);
  try {
    const recoveryKey = await encodeRecoveryKey(rkRaw);
    return { recoveryKey, ...(await recoveryMaterialFromBytes(rkRaw)) };
  } finally {
    wipe(rkRaw);
  }
}

/** Unwraps VK into a temporary extractable AES-GCM handle, used only to re-wrap it under another KEK. */
async function unwrapForRewrap(kek: Kek, wrap: unknown, b: WrapBinding): Promise<CryptoKey> {
  checkKek(kek);
  return unwrapKeyEnvelope(wrap, kek.key, wrapAad(kek.kind, b), { algorithm: "AES-GCM", extractable: true, usages: ["encrypt"] });
}

/** Sign-up: everything the server stores, plus the recovery key to show once and an unlocked keyring. */
export async function createAccountKeys(input: {
  email: string;
  password: string;
  userId?: string;
  /** Defaults to newKdfParams(); validated against the floor. */
  kdf?: KdfParams;
  runner?: KdfRunner;
}): Promise<AccountKeyMaterial> {
  const userId = checkUserId(input.userId ?? randomId());
  const kdf = input.kdf ?? newKdfParams();
  const binding = { userId, keyVersion: INITIAL_KEY_VERSION };
  const { authKey, mpKek } = await passwordMaterial(input.email, input.password, kdf, input.runner ?? deriveMasterRootKey);
  const { recoveryKey, recoveryAuthKey, rkKek } = await newRecoveryKey();
  // VK generated by the platform CSPRNG; extractable only so it can be wrapped, then dropped.
  const vk = await subtle().generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt"]);
  const wrapMP = await wrapKeyEnvelope(vk, mpKek.key, wrapAad("mp", binding));
  const wrapRK = await wrapKeyEnvelope(vk, rkKek.key, wrapAad("rk", binding));
  const keyring = await unwrapVaultKey(mpKek, wrapMP, binding); // also proves the wrap round-trips
  return { userId, keyVersion: INITIAL_KEY_VERSION, kdf, authKey, recoveryAuthKey, recoveryKey, wrapMP, wrapRK, keyring };
}

/** Login/unlock: authKey for the server and the MP-KEK for unwrapping wrapMP locally. */
export async function deriveLoginMaterial(input: {
  email: string;
  password: string;
  kdf: KdfParams;
  runner?: KdfRunner;
}): Promise<{ authKey: string; mpKek: Kek }> {
  return passwordMaterial(input.email, input.password, input.kdf, input.runner ?? deriveMasterRootKey);
}

/** Recovery: recoveryAuthKey for the server and the RK-KEK for unwrapping wrapRK. */
export async function deriveRecoveryMaterial(recoveryKey: string): Promise<{ recoveryAuthKey: string; rkKek: Kek }> {
  return recoveryMaterialFromBytes(await parseRecoveryKey(recoveryKey));
}

/**
 * Unwraps VK (AAD "pv|v1|vk|<kek.kind>|<userId>|<keyVersion>") straight into a non-extractable HKDF
 * key and returns an unlocked keyring. Wrong password/key or swapped wrap → "decryption_failed".
 */
export async function unwrapVaultKey(kek: Kek, wrap: unknown, binding: WrapBinding): Promise<VaultKeyring> {
  checkKek(kek);
  const vk = await unwrapKeyEnvelope(wrap, kek.key, wrapAad(kek.kind, binding), {
    algorithm: "HKDF",
    extractable: false,
    usages: ["deriveKey", "deriveBits"],
  });
  return createKeyringFromVaultKey(vk);
}

/**
 * Master-password change (currentKek = MP-KEK, currentWrap = wrapMP) or recovery
 * (currentKek = RK-KEK, currentWrap = wrapRK): new salt/params, new authKey, VK re-wrapped as wrapMP.
 */
export async function rewrapForNewPassword(input: {
  currentKek: Kek;
  currentWrap: unknown;
  userId: string;
  keyVersion: number;
  email: string;
  newPassword: string;
  kdf?: KdfParams;
  runner?: KdfRunner;
}): Promise<{ kdf: KdfParams; authKey: string; wrapMP: Envelope; mpKek: Kek }> {
  const binding = { userId: input.userId, keyVersion: input.keyVersion };
  const vk = await unwrapForRewrap(input.currentKek, input.currentWrap, binding);
  const kdf = input.kdf ?? newKdfParams();
  const { authKey, mpKek } = await passwordMaterial(input.email, input.newPassword, kdf, input.runner ?? deriveMasterRootKey);
  const wrapMP = await wrapKeyEnvelope(vk, mpKek.key, wrapAad("mp", binding));
  return { kdf, authKey, wrapMP, mpKek };
}

/** New recovery key (old one stops working once the server replaces wrapRK + verifier). */
export async function regenerateRecoveryKey(input: {
  currentKek: Kek;
  currentWrap: unknown;
  userId: string;
  keyVersion: number;
}): Promise<{ recoveryKey: string; recoveryAuthKey: string; wrapRK: Envelope }> {
  const binding = { userId: input.userId, keyVersion: input.keyVersion };
  const vk = await unwrapForRewrap(input.currentKek, input.currentWrap, binding);
  const { recoveryKey, recoveryAuthKey, rkKek } = await newRecoveryKey();
  const wrapRK = await wrapKeyEnvelope(vk, rkKek.key, wrapAad("rk", binding));
  return { recoveryKey, recoveryAuthKey, wrapRK };
}
