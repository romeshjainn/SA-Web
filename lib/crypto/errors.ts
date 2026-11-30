export type VaultCryptoErrorCode =
  | "decrypt_failed"
  | "invalid_envelope"
  | "invalid_encoding"
  | "invalid_kdf_params"
  | "invalid_recovery_key"
  | "invalid_key_material";

const MESSAGES: Record<VaultCryptoErrorCode, string> = {
  decrypt_failed: "Decryption failed.",
  invalid_envelope: "Encrypted data is malformed.",
  invalid_encoding: "Encoded data is malformed.",
  invalid_kdf_params: "Key derivation parameters are not acceptable.",
  invalid_recovery_key: "Recovery key is invalid.",
  invalid_key_material: "Key material is invalid.",
};

export class VaultCryptoError extends Error {
  readonly code: VaultCryptoErrorCode;

  constructor(code: VaultCryptoErrorCode = "decrypt_failed") {
    super(MESSAGES[code]);
    this.name = "VaultCryptoError";
    this.code = code;
  }
}

export function isVaultCryptoError(error: unknown): error is VaultCryptoError {
  return error instanceof VaultCryptoError;
}
