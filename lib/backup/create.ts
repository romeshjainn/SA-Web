import { fileAad, fileKeyAad, itemAad } from "@/lib/crypto/aad";
import { decodeEnvelope, decryptBytes, decryptRaw, isEnvelope, sha256Hex } from "@/lib/crypto/aead";
import { toBase64Url } from "@/lib/crypto/encoding";
import { assertKdfParams } from "@/lib/crypto/kdf";
import { unwrapKey } from "@/lib/crypto/keys";
import type { Envelope } from "@/lib/crypto/types";
import { BackupError } from "./errors";
import {
  BACKUP_COLLECTIONS,
  BACKUP_FORMAT,
  BACKUP_MAX_ATTACHMENT_BYTES,
  BACKUP_VERSION,
  backupFilename,
  canonicalJson,
  parseBackupText,
  summarizeBackup,
  type BackupAttachment,
  type BackupBody,
  type BackupItem,
} from "./format";
import { deriveBackupMacKey, signBackupBody } from "./mac";
import type {
  BackupEntryFailure,
  BackupSourceAttachment,
  BackupSourceItem,
  CreateBackupOptions,
  CreateBackupResult,
} from "./types";

const COLLECTIONS = new Set<string>(BACKUP_COLLECTIONS);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHA256_RE = /^[0-9a-f]{64}$/;

function cleanEnvelope(env: Envelope): Envelope {
  return { v: 1, iv: env.iv, ct: env.ct };
}

function normalizeTimestamp(value: string | null): string | null {
  if (!value) return null;
  const time = Date.parse(value);
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

async function exportItem(
  row: BackupSourceItem,
  userId: string,
  vaultKey: CryptoKey,
): Promise<BackupItem | BackupEntryFailure["reason"]> {
  if (
    typeof row.id !== "string" ||
    row.id.length < 1 ||
    row.id.length > 64 ||
    !COLLECTIONS.has(row.collection) ||
    !isEnvelope(row.envelope)
  ) {
    return "invalid_entry";
  }
  try {
    const { iv, ct } = decodeEnvelope(row.envelope);
    const plaintext = await decryptRaw(vaultKey, iv, ct, itemAad(userId, row.collection, row.id));
    plaintext.fill(0);
  } catch {
    return "decrypt_failed";
  }
  return {
    id: row.id,
    collection: row.collection,
    envelope: cleanEnvelope(row.envelope),
    clientUpdatedAt: normalizeTimestamp(row.client_updated_at),
  };
}

async function exportAttachment(
  row: BackupSourceAttachment,
  userId: string,
  vaultKey: CryptoKey,
  fetchAttachment: (id: string) => Promise<Uint8Array>,
): Promise<BackupAttachment | BackupEntryFailure["reason"]> {
  if (
    typeof row.id !== "string" ||
    !UUID_RE.test(row.id) ||
    (row.item_id !== null && (row.item_id.length < 1 || row.item_id.length > 64)) ||
    !Number.isInteger(row.size_bytes) ||
    row.size_bytes <= 0 ||
    row.size_bytes > BACKUP_MAX_ATTACHMENT_BYTES ||
    !SHA256_RE.test(row.sha256) ||
    !isEnvelope(row.wrapped_key)
  ) {
    return "invalid_entry";
  }
  let ciphertext: Uint8Array;
  try {
    ciphertext = await fetchAttachment(row.id);
    if (!(ciphertext instanceof Uint8Array)) return "fetch_failed";
  } catch {
    return "fetch_failed";
  }
  if ((await sha256Hex(ciphertext)) !== row.sha256) return "integrity_failed";
  try {
    const fileKey = await unwrapKey(row.wrapped_key, vaultKey, fileKeyAad(userId, row.id));
    const plaintext = await decryptBytes(fileKey, ciphertext, fileAad(userId, row.id));
    plaintext.fill(0);
  } catch {
    return "decrypt_failed";
  }
  return {
    id: row.id,
    itemId: row.item_id,
    sizeBytes: row.size_bytes,
    sha256: row.sha256,
    wrappedKey: cleanEnvelope(row.wrapped_key),
    data: toBase64Url(ciphertext),
  };
}

export async function createBackup(options: CreateBackupOptions): Promise<CreateBackupResult> {
  const { userId, vaultKey, keyring, rows, onProgress } = options;
  const sourceAttachments = (options.attachments ?? []).filter((a) => !a.deleted);
  if (typeof userId !== "string" || userId.length === 0 || userId.length > 128) {
    throw new BackupError("invalid_input");
  }
  if (!keyring || !isEnvelope(keyring.wrapped_key)) throw new BackupError("invalid_input");
  try {
    assertKdfParams(keyring.kdf);
  } catch {
    throw new BackupError("invalid_input");
  }
  if (sourceAttachments.length > 0 && typeof options.fetchAttachment !== "function") {
    throw new BackupError("invalid_input");
  }

  const macKey = await deriveBackupMacKey(vaultKey);
  const failures: BackupEntryFailure[] = [];
  const seenItems = new Set<string>();
  const seenAttachments = new Set<string>();

  const liveRows = rows.filter((row) => !row.deleted && row.envelope !== null);
  const items: BackupItem[] = [];
  onProgress?.({ phase: "items", done: 0, total: liveRows.length });
  for (const [index, row] of liveRows.entries()) {
    if (seenItems.has(row.id)) {
      failures.push({ kind: "item", id: row.id, reason: "invalid_entry" });
    } else {
      seenItems.add(row.id);
      const result = await exportItem(row, userId, vaultKey);
      if (typeof result === "string") failures.push({ kind: "item", id: row.id, reason: result });
      else items.push(result);
    }
    onProgress?.({ phase: "items", done: index + 1, total: liveRows.length });
  }

  const attachments: BackupAttachment[] = [];
  onProgress?.({ phase: "attachments", done: 0, total: sourceAttachments.length });
  for (const [index, row] of sourceAttachments.entries()) {
    if (seenAttachments.has(row.id)) {
      failures.push({ kind: "attachment", id: row.id, reason: "invalid_entry" });
    } else {
      seenAttachments.add(row.id);
      const result = await exportAttachment(row, userId, vaultKey, options.fetchAttachment!);
      if (typeof result === "string") failures.push({ kind: "attachment", id: row.id, reason: result });
      else attachments.push(result);
    }
    onProgress?.({ phase: "attachments", done: index + 1, total: sourceAttachments.length });
  }

  onProgress?.({ phase: "finalizing", done: 0, total: 1 });
  const now = options.now ?? new Date();
  const kdf = keyring.kdf;
  const body: BackupBody = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    createdAt: now.toISOString(),
    userId,
    kdf: {
      alg: kdf.alg,
      v: kdf.v,
      memoryKiB: kdf.memoryKiB,
      iterations: kdf.iterations,
      parallelism: kdf.parallelism,
      salt: kdf.salt,
    },
    wrappedKey: cleanEnvelope(keyring.wrapped_key),
    items,
    attachments,
  };
  const mac = await signBackupBody(macKey, canonicalJson(body));
  const text = JSON.stringify({ ...body, mac });

  let summary;
  try {
    summary = summarizeBackup(parseBackupText(text).file);
  } catch {
    throw new BackupError("invalid_input");
  }
  onProgress?.({ phase: "done", done: 1, total: 1 });
  return { text, filename: backupFilename(now), summary, failures };
}
