/**
 * Public API of the client-side crypto core. Test-only helpers ('./testing'), raw Argon2id
 * ('./argon2') and the browser worker runner ('./kdf-client', client-only) are deliberately not
 * re-exported here.
 */
export type * from "./types";
export { CryptoError, isCryptoError, type CryptoErrorCode } from "./errors";
export { base64UrlDecode, base64UrlEncode, constantTimeEqual, utf8Decode, utf8Encode, wipe } from "./encoding";
export { randomBytes, randomId } from "./random";
export {
  assertKdfAcceptable,
  DEFAULT_KDF,
  KDF_CEILING,
  KDF_FLOOR,
  kdfNeedsUpgrade,
  newKdfParams,
  normaliseEmail,
  normalisePassword,
} from "./kdf";
export { buildAad, buildVaultKeyWrapAad } from "./aad";
export { open, seal } from "./aead";
export { encodeRecoveryKey, parseRecoveryKey } from "./recovery-key";
export {
  getKeyring,
  isKeyringUnlocked,
  lockKeyring,
  requireKeyring,
  setKeyring,
  subscribeKeyringLock,
} from "./keyring";
export {
  createAccountKeys,
  deriveLoginMaterial,
  deriveRecoveryMaterial,
  INITIAL_KEY_VERSION,
  regenerateRecoveryKey,
  rewrapForNewPassword,
  unwrapVaultKey,
  type AccountKeyMaterial,
  type WrapBinding,
} from "./keys";
export { decryptRecord, encryptRecord, MAX_RECORD_PLAINTEXT_BYTES } from "./records";
