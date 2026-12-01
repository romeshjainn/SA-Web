import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { parseKeyringRecord, type KeyringRecord } from "./keyring";
import type { VaultKeyMaterial } from "./subkeys";

export const DEVICE_KEY_DB = "vault-device-key";
export const DEVICE_KEY_MARKER_PREFIX = "vault:device-key:";
const STORE = "keys";

export type DeviceKey = { keyring: KeyringRecord; material: VaultKeyMaterial };

export type DeviceKeyStore = {
  get(userId: string): Promise<DeviceKey | null>;
  put(userId: string, deviceKey: DeviceKey): Promise<void>;
  delete(userId: string): Promise<void>;
};

type StoredDeviceKey = DeviceKey & { id: string };

interface DeviceKeySchema extends DBSchema {
  keys: { key: string; value: StoredDeviceKey };
}

let dbPromise: Promise<IDBPDatabase<DeviceKeySchema>> | null = null;

function db() {
  if (!dbPromise) {
    dbPromise = openDB<DeviceKeySchema>(DEVICE_KEY_DB, 1, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE);
      },
    });
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

function readMarker(userId: string): string | null {
  try {
    return localStorage.getItem(`${DEVICE_KEY_MARKER_PREFIX}${userId}`);
  } catch {
    return null;
  }
}

function removeMarker(userId: string) {
  try {
    localStorage.removeItem(`${DEVICE_KEY_MARKER_PREFIX}${userId}`);
  } catch {}
}

export function createIdbDeviceKeyStore(): DeviceKeyStore | null {
  if (typeof indexedDB === "undefined") return null;
  return {
    async get(userId) {
      const marker = readMarker(userId);
      if (!marker) return null;
      const value = await (await db()).get(STORE, userId);
      if (!value || value.id !== marker || readMarker(userId) !== marker) return null;
      return { keyring: parseKeyringRecord(value.keyring), material: value.material };
    },
    async put(userId, deviceKey) {
      const id = crypto.randomUUID();
      localStorage.setItem(`${DEVICE_KEY_MARKER_PREFIX}${userId}`, id);
      await (await db()).put(STORE, { ...deviceKey, id }, userId);
    },
    async delete(userId) {
      removeMarker(userId);
      await (await db()).delete(STORE, userId);
    },
  };
}

export async function clearDeviceKey(userId: string): Promise<void> {
  await createIdbDeviceKeyStore()?.delete(userId);
}
