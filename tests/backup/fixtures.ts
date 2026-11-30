import { fileAad, fileKeyAad, itemAad, keyringAad } from "@/lib/crypto/aad";
import { decryptBytes, decryptJson, encryptBytes, encryptJson, sha256Hex } from "@/lib/crypto/aead";
import { deriveMasterKey } from "@/lib/crypto/kdf";
import { generateVaultKey, unwrapKey, wrapKey } from "@/lib/crypto/keys";
import { randomBytes, randomId } from "@/lib/crypto/random";
import type { Envelope, KdfParams } from "@/lib/crypto/types";
import type {
  BackupSourceAttachment,
  BackupSourceItem,
  BackupSourceKeyring,
  RestoredAttachment,
  RestoredItem,
  RestoreWriter,
} from "@/lib/backup/types";
import { minimumKdfParams } from "../crypto/fixtures";

export const PASSWORD = "correct horse battery staple";

export type TestVault = {
  userId: string;
  vaultKey: CryptoKey;
  kdf: KdfParams;
  keyring: BackupSourceKeyring;
  rows: BackupSourceItem[];
  attachments: BackupSourceAttachment[];
  blobs: Map<string, Uint8Array>;
  plaintexts: Map<string, unknown>;
  files: Map<string, Uint8Array>;
};

export async function createTestVault(password = PASSWORD): Promise<TestVault> {
  const userId = randomId();
  const vaultKey = await generateVaultKey();
  const kdf = minimumKdfParams();
  const masterKey = await deriveMasterKey(password, kdf);
  const keyring: BackupSourceKeyring = {
    kdf,
    wrapped_key: await wrapKey(vaultKey, masterKey, keyringAad(userId, "master")),
  };
  return {
    userId,
    vaultKey,
    kdf,
    keyring,
    rows: [],
    attachments: [],
    blobs: new Map(),
    plaintexts: new Map(),
    files: new Map(),
  };
}

export async function addItem(
  vault: TestVault,
  collection: BackupSourceItem["collection"],
  value: unknown,
  id: string = randomId(),
): Promise<string> {
  vault.rows.push({
    id,
    collection,
    envelope: await encryptJson(vault.vaultKey, value, itemAad(vault.userId, collection, id)),
    deleted: false,
    client_updated_at: "2026-11-01T10:00:00.000Z",
  });
  vault.plaintexts.set(id, value);
  return id;
}

export async function addAttachment(vault: TestVault, itemId: string | null, size = 2048): Promise<string> {
  const id = randomId();
  const plaintext = randomBytes(size);
  const fileKey = await generateVaultKey();
  const ciphertext = await encryptBytes(fileKey, plaintext, fileAad(vault.userId, id));
  vault.attachments.push({
    id,
    item_id: itemId,
    size_bytes: size,
    sha256: await sha256Hex(ciphertext),
    wrapped_key: await wrapKey(fileKey, vault.vaultKey, fileKeyAad(vault.userId, id)),
    deleted: false,
  });
  vault.blobs.set(id, ciphertext);
  vault.files.set(id, plaintext);
  return id;
}

export function fetcherFor(vault: TestVault) {
  return async (id: string) => {
    const blob = vault.blobs.get(id);
    if (!blob) throw new Error("missing");
    return blob;
  };
}

export type MemoryWriter = RestoreWriter & {
  items: Map<string, RestoredItem>;
  attachments: Map<string, RestoredAttachment>;
};

export function memoryWriter(failItemIds: Set<string> = new Set(), failMessage = "network"): MemoryWriter {
  const items = new Map<string, RestoredItem>();
  const attachments = new Map<string, RestoredAttachment>();
  return {
    items,
    attachments,
    async writeItem(item) {
      if (failItemIds.has(item.id)) throw new Error(failMessage);
      items.set(item.id, item);
    },
    async writeAttachment(attachment) {
      if (failItemIds.has(attachment.id)) throw new Error(failMessage);
      attachments.set(attachment.id, attachment);
    },
  };
}

export async function decryptRestoredItem(
  vaultKey: CryptoKey,
  userId: string,
  item: { id: string; collection: string; envelope: Envelope },
) {
  return decryptJson<unknown>(vaultKey, item.envelope, itemAad(userId, item.collection, item.id));
}

export async function decryptRestoredAttachment(vaultKey: CryptoKey, userId: string, attachment: RestoredAttachment) {
  const fileKey = await unwrapKey(attachment.wrappedKey, vaultKey, fileKeyAad(userId, attachment.id));
  return decryptBytes(fileKey, attachment.ciphertext, fileAad(userId, attachment.id));
}

export type BackupJson = {
  version: number;
  createdAt: string;
  mac: string;
  extra?: boolean;
  kdf: { memoryKiB: number };
  wrappedKey: { ct: string };
  items: { id: string; collection: string; envelope: { ct: string } }[];
  attachments: { data: string }[];
};

export function mutate(text: string, fn: (file: BackupJson) => void): string {
  const file = JSON.parse(text) as BackupJson;
  fn(file);
  return JSON.stringify(file);
}

export function flipChar(value: string, index = Math.floor(value.length / 2)): string {
  const char = value[index] === "A" ? "B" : "A";
  return value.slice(0, index) + char + value.slice(index + 1);
}
