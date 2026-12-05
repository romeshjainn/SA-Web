/**
 * Crypto errors carry a code and a FIXED generic message. Callers cannot attach details, so no
 * plaintext, key material, password or ciphertext can ever end up in an error message or log.
 */
export type CryptoErrorCode =
  | "decryption_failed"
  | "invalid_input"
  | "kdf_rejected"
  | "kdf_failed"
  | "locked"
  | "invalid_recovery_key"
  | "payload_too_large"
  | "unsupported_environment";

const MESSAGES: Readonly<Record<CryptoErrorCode, string>> = Object.freeze({
  decryption_failed: "Decryption failed.",
  invalid_input: "Invalid cryptographic input.",
  kdf_rejected: "Key derivation parameters were rejected.",
  kdf_failed: "Key derivation failed.",
  locked: "The vault is locked.",
  invalid_recovery_key: "The recovery key is not valid.",
  payload_too_large: "The data is too large to encrypt.",
  unsupported_environment: "This environment does not support the required cryptography.",
});

export class CryptoError extends Error {
  readonly code: CryptoErrorCode;

  constructor(code: CryptoErrorCode) {
    super(MESSAGES[code]);
    this.name = "CryptoError";
    this.code = code;
  }
}

export function isCryptoError(value: unknown): value is CryptoError {
  return value instanceof CryptoError;
}
