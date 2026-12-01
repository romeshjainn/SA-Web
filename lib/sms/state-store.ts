import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { smsStateAad } from "@/lib/crypto/aad";
import { decryptJson, encryptJson, isEnvelope } from "@/lib/crypto/aead";
import type { Envelope } from "@/lib/crypto/types";
import type { SmsState } from "@/lib/sms/types";

const DB_NAME = "vault-sms";
const STORE = "state";

interface SmsStateSchema extends DBSchema {
  state: { key: string; value: Envelope };
}

async function withDb<T>(run: (db: IDBPDatabase<SmsStateSchema>) => Promise<T>): Promise<T> {
  const db = await openDB<SmsStateSchema>(DB_NAME, 1, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(STORE)) database.createObjectStore(STORE);
    },
  });
  try {
    return await run(db);
  } finally {
    db.close();
  }
}

export function emptySmsState(now: number): SmsState {
  return { v: 1, startedAt: now, processed: 0, updates: 0, seen: {}, records: [], derived: {} };
}

export async function readSmsState(userId: string, vaultKey: CryptoKey): Promise<SmsState | null> {
  const envelope = await withDb((db) => db.get(STORE, userId));
  if (!isEnvelope(envelope)) return null;
  try {
    const state = await decryptJson<SmsState>(vaultKey, envelope, smsStateAad(userId));
    return state.v === 1 ? state : null;
  } catch {
    return null;
  }
}

export async function writeSmsState(userId: string, vaultKey: CryptoKey, state: SmsState, isActive: () => boolean = () => true): Promise<void> {
  const envelope = await encryptJson(vaultKey, state, smsStateAad(userId));
  await withDb(async (db) => {
    if (isActive()) await db.put(STORE, envelope, userId);
  });
}

export async function clearSmsState(userId: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  await withDb((db) => db.delete(STORE, userId));
}
