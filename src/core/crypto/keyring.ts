/**
 * In-memory vault keyring: non-extractable subkeys derived from VK. Never serialisable, never in
 * React state or storage. A module-level singleton holds the current keyring; lock drops it.
 */
import { CryptoError } from "./errors";
import { deriveAesKey, HKDF_INFO, type HkdfInfo } from "./hkdf";
import type { SubkeyPurpose, VaultKeyring } from "./types";

const SUBKEYS: Readonly<Record<SubkeyPurpose, { info: HkdfInfo; usages: KeyUsage[] }>> = Object.freeze({
  "item-wrap": { info: HKDF_INFO.itemWrap, usages: ["wrapKey", "unwrapKey"] },
  "local-store": { info: HKDF_INFO.localStore, usages: ["encrypt", "decrypt"] },
  "search-index": { info: HKDF_INFO.searchIndex, usages: ["encrypt", "decrypt"] },
  backup: { info: HKDF_INFO.backup, usages: ["encrypt", "decrypt"] },
});

class MemoryVaultKeyring implements VaultKeyring {
  #keys: Map<SubkeyPurpose, CryptoKey> | null;

  constructor(keys: Map<SubkeyPurpose, CryptoKey>) {
    this.#keys = keys;
  }

  get unlocked(): boolean {
    return this.#keys !== null;
  }

  subkey(purpose: SubkeyPurpose): CryptoKey {
    if (this.#keys === null) throw new CryptoError("locked");
    const key = this.#keys.get(purpose);
    if (!key) throw new CryptoError("invalid_input");
    return key;
  }

  wipe(): void {
    this.#keys?.clear();
    this.#keys = null;
  }

  toJSON(): never {
    throw new CryptoError("invalid_input");
  }

  toString(): string {
    return "[VaultKeyring]";
  }
}

/** Derives every subkey from the (non-extractable HKDF) vault key. */
export async function createKeyringFromVaultKey(vaultKey: CryptoKey): Promise<VaultKeyring> {
  const entries = await Promise.all(
    (Object.keys(SUBKEYS) as SubkeyPurpose[]).map(
      async (p) => [p, await deriveAesKey(vaultKey, SUBKEYS[p].info, SUBKEYS[p].usages)] as const,
    ),
  );
  return new MemoryVaultKeyring(new Map(entries));
}

// ---- singleton -------------------------------------------------------------------------------

type LockListener = (unlocked: boolean) => void;
let current: VaultKeyring | null = null;
const listeners = new Set<LockListener>();

function notify(unlocked: boolean): void {
  for (const l of [...listeners]) {
    try {
      l(unlocked);
    } catch {
      // Keys are already wiped/installed; a faulty listener must not stop other listeners.
      // Errors are not logged (they could carry UI data) — listeners must handle their own errors.
    }
  }
}

/** The current unlocked keyring, or null when locked. */
export function getKeyring(): VaultKeyring | null {
  return current?.unlocked ? current : null;
}

/** The current keyring; throws CryptoError("locked") when locked. */
export function requireKeyring(): VaultKeyring {
  const k = getKeyring();
  if (!k) throw new CryptoError("locked");
  return k;
}

export function isKeyringUnlocked(): boolean {
  return getKeyring() !== null;
}

/** Installs an unlocked keyring; a different previous keyring is wiped. */
export function setKeyring(keyring: VaultKeyring): void {
  if (!keyring?.unlocked) throw new CryptoError("locked");
  if (current && current !== keyring) current.wipe();
  current = keyring;
  notify(true);
}

/** Wipes and drops the current keyring (manual lock, idle timer, logout). */
export function lockKeyring(): void {
  const had = current !== null;
  current?.wipe();
  current = null;
  if (had) notify(false);
}

/** Subscribes to lock-state changes; returns an unsubscribe function. */
export function subscribeKeyringLock(listener: LockListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
