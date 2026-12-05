/**
 * Client-only cryptography contract (docs/security/CRYPTO_ARCHITECTURE.md). Implemented in Phase 03.
 * Keys are non-extractable CryptoKey objects held only by the in-memory keyring.
 */
export interface KdfParams {
  alg: "argon2id";
  /** Argon2 version (19 = 0x13). */
  v: 19;
  /** Memory in KiB. */
  m: number;
  /** Iterations. */
  t: number;
  /** Parallelism lanes. */
  p: number;
  /** base64url, 16 bytes. */
  salt: string;
}

/** Versioned AEAD envelope; unknown `v`/`alg` fail closed. */
export interface Envelope {
  v: 1;
  alg: "A256GCM";
  /** base64url 12-byte IV. */
  iv: string;
  /** base64url ciphertext || tag. */
  ct: string;
}

/** Encrypted record payload: per-write DEK wrapped by the item-wrap key, body encrypted by the DEK. */
export interface RecordCiphertext {
  v: 1;
  dek: Envelope;
  body: Envelope;
}


export type SubkeyPurpose = "item-wrap" | "local-store" | "search-index" | "backup";

export interface VaultKeyring {
  readonly unlocked: boolean;
  subkey(purpose: SubkeyPurpose): CryptoKey;
  /** Drops every key reference (lock/logout). */
  wipe(): void;
}

/** Byte arrays backed by a plain ArrayBuffer (what Web Crypto accepts). */
export type Bytes = Uint8Array<ArrayBuffer>;

/**
 * AAD fields for a record (CRYPTO_ARCHITECTURE.md §3, threat model G-04). Serialised as
 * "pv|v1|purpose|ownerId|recordType|recordId|revision". `revision` is the server revision of the
 * record version, so an older authentic version cannot be replayed under a newer revision.
 */
export interface RecordAadFields {
  purpose: string;
  ownerId: string;
  recordType: string;
  recordId: string;
  /** Non-negative safe integer. */
  revision: number;
}

/** Which secret wraps the vault key: master password ("mp") or recovery key ("rk"). */
export type WrapKind = "mp" | "rk";

/** Key-encryption key tagged with its kind so the wrap AAD can never be paired with the wrong KEK. */
export interface Kek {
  readonly kind: WrapKind;
  readonly key: CryptoKey;
}

/** Runs Argon2id for (normalised password bytes, params, email) → 32-byte master root key. */
export type KdfRunner = (passwordUtf8: Bytes, kdf: KdfParams, email: string) => Promise<Bytes>;
