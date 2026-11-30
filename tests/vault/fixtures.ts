import { randomToken } from "@/lib/crypto/random";
import type { KdfParams } from "@/lib/crypto/types";
import { createAttemptLimiter, type BackoffStorage } from "@/lib/vault/backoff";
import { VaultSessionError } from "@/lib/vault/errors";
import type { KeyringRecord, KeyringRepo, NewKeyring } from "@/lib/vault/keyring";
import type { KeyringCache } from "@/lib/vault/keyring-cache";
import { createVaultSessionCore, type VaultSessionCoreOptions } from "@/lib/vault/session-core";

export const USER_ID = "7f0c1f7e-5d7a-4f43-9d6b-0b1a2c3d4e5f";
export const PASSWORD = "Correct-Horse-42!";
export const NEW_PASSWORD = "Another-Battery-77?";

export function fastKdfParams(): KdfParams {
  return { alg: "argon2id", v: 19, memoryKiB: 19456, iterations: 2, parallelism: 1, salt: randomToken(16) };
}

export class MemoryStorage implements BackoffStorage {
  private map = new Map<string, string>();
  getItem(key: string) {
    return this.map.has(key) ? (this.map.get(key) as string) : null;
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  clear() {
    this.map.clear();
  }
  get size() {
    return this.map.size;
  }
}

export type MemoryRepo = KeyringRepo & {
  record: KeyringRecord | null;
  offline: boolean;
  sessionActive: boolean;
  dropUpdateResponse: boolean;
  calls: { load: number; create: number; update: number; sessionCheck: number };
};

function sameEnvelope(a: KeyringRecord["wrappedKey"] | null, b: KeyringRecord["wrappedKey"] | null) {
  return a === null || b === null ? a === b : a.iv === b.iv && a.ct === b.ct;
}

export function createMemoryRepo(initial: KeyringRecord | null = null): MemoryRepo {
  let version = 0;
  const stamp = () => `2026-11-28T00:00:00.${String(++version).padStart(6, "0")}+00:00`;
  const repo: MemoryRepo = {
    record: initial,
    offline: false,
    sessionActive: true,
    dropUpdateResponse: false,
    calls: { load: 0, create: 0, update: 0, sessionCheck: 0 },
    async load() {
      repo.calls.load++;
      if (repo.offline) throw new VaultSessionError("network");
      return repo.record ? structuredClone(repo.record) : null;
    },
    async create(_userId: string, keyring: NewKeyring) {
      repo.calls.create++;
      if (repo.offline) throw new VaultSessionError("network");
      if (repo.record) throw new VaultSessionError("already_setup");
      repo.record = { ...structuredClone(keyring), keyVersion: 1, updatedAt: stamp(), unlockEpoch: 1 };
      return structuredClone(repo.record);
    },
    async update(_userId, patch, expectedUpdatedAt) {
      repo.calls.update++;
      if (repo.offline) throw new VaultSessionError("network");
      if (!repo.record || repo.record.updatedAt !== expectedUpdatedAt) throw new VaultSessionError("conflict");
      const next = { ...repo.record, ...structuredClone(patch) };
      const bumped =
        !sameEnvelope(repo.record.wrappedKey, next.wrappedKey) ||
        !sameEnvelope(repo.record.wrappedKeyRecovery, next.wrappedKeyRecovery);
      repo.record = { ...next, updatedAt: stamp(), unlockEpoch: (repo.record.unlockEpoch ?? 1) + (bumped ? 1 : 0) };
      if (repo.dropUpdateResponse) throw new VaultSessionError("network");
      return structuredClone(repo.record);
    },
    async isSessionActive() {
      repo.calls.sessionCheck++;
      if (repo.offline) throw new VaultSessionError("network");
      return repo.sessionActive;
    },
  };
  return repo;
}

export function createMemoryCache(): KeyringCache & { map: Map<string, KeyringRecord> } {
  const map = new Map<string, KeyringRecord>();
  return {
    map,
    async get(userId) {
      return map.has(userId) ? structuredClone(map.get(userId) as KeyringRecord) : null;
    },
    async put(userId, record) {
      map.set(userId, structuredClone(record));
    },
    async delete(userId) {
      map.delete(userId);
    },
  };
}

export function makeCore(overrides: Partial<VaultSessionCoreOptions> & { now?: () => number; storage?: MemoryStorage } = {}) {
  const repo = (overrides.repo as MemoryRepo | undefined) ?? createMemoryRepo();
  const storage = overrides.storage ?? new MemoryStorage();
  const limiter = overrides.limiter ?? createAttemptLimiter({ storage, now: overrides.now });
  const core = createVaultSessionCore({
    userId: USER_ID,
    kdfParams: fastKdfParams,
    isOffline: () => false,
    ...overrides,
    repo,
    limiter,
  });
  return { core, repo, storage, limiter };
}

export async function encryptProbe(key: CryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode("probe"));
  return { iv, ct };
}

export async function decryptProbe(key: CryptoKey, probe: { iv: Uint8Array<ArrayBuffer>; ct: ArrayBuffer }) {
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: probe.iv }, key, probe.ct));
}
