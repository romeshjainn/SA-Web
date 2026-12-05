/**
 * Encrypted local storage contract (IndexedDB, Phase 04). Values are envelopes under the
 * local-store subkey; nothing is written in plaintext.
 */
export interface EncryptedKvStore {
  get<T>(store: string, key: string): Promise<T | undefined>;
  put<T>(store: string, key: string, value: T): Promise<void>;
  delete(store: string, key: string): Promise<void>;
  keys(store: string): Promise<string[]>;
  /** Removes every local vault object (logout/wipe policy). */
  wipeAll(): Promise<void>;
}

/** Encrypted blob storage (documents/scans): client encrypts; server stores ciphertext only. */
export interface BlobStore {
  put(blobId: string, ciphertext: Uint8Array, meta: { size: number; chunks: number }): Promise<void>;
  get(blobId: string): Promise<Uint8Array>;
  delete(blobId: string): Promise<void>;
}
