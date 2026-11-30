import { fileAad, fileKeyAad, itemAad, keyringAad } from "@/lib/crypto/aad";
import {
  decryptBytes,
  decodeEnvelope,
  decryptRaw,
  encryptBytes,
  encryptRaw,
  encodeEnvelope,
  isEnvelope,
  sha256Hex,
} from "@/lib/crypto/aead";
import { fromBase64Url, utf8Decode, utf8Encode } from "@/lib/crypto/encoding";
import { isVaultCryptoError } from "@/lib/crypto/errors";
import { deriveMasterKey } from "@/lib/crypto/kdf";
import { generateVaultKey, unwrapKey, wrapKey } from "@/lib/crypto/keys";
import type { Envelope } from "@/lib/crypto/types";
import { BackupError } from "./errors";
import { parseBackupText, summarizeBackup, type BackupAttachment, type BackupItem } from "./format";
import { deriveBackupMacKey, verifyBackupBody } from "./mac";
import type {
  BackupEntryFailure,
  BackupFailureReason,
  RestoreBackupOptions,
  RestoreCounts,
  RestoreReport,
} from "./types";

class EntryFailure extends Error {
  constructor(readonly reason: BackupFailureReason) {
    super(reason);
  }
}

function isFatalWriteError(error: unknown): boolean {
  return error instanceof Error && (error as { fatal?: unknown }).fatal === true;
}

function writeFailureReason(error: unknown): BackupFailureReason {
  const message = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  return message.includes("VAULT_QUOTA_EXCEEDED") ? "quota_exceeded" : "write_failed";
}

async function unlockBackup(password: string, file: ReturnType<typeof parseBackupText>["file"]) {
  let masterKey: CryptoKey;
  try {
    masterKey = await deriveMasterKey(password, file.kdf);
  } catch (error) {
    if (isVaultCryptoError(error) && error.code === "invalid_kdf_params") throw new BackupError("invalid_format");
    if (isVaultCryptoError(error) && error.code === "invalid_key_material") throw new BackupError("wrong_password");
    throw new BackupError("key_derivation_failed");
  }
  try {
    return await unwrapKey(file.wrappedKey, masterKey, keyringAad(file.userId, "master"), { extractable: true });
  } catch {
    throw new BackupError("wrong_password");
  }
}

type AttachmentRewrite = { id: string; wrappedKey: Envelope; sha256: string };

const MAX_REF_DEPTH = 32;

function rewriteAttachmentRefs(value: unknown, rewrites: Map<string, AttachmentRewrite>, depth = 0): boolean {
  if (depth > MAX_REF_DEPTH || typeof value !== "object" || value === null) return false;
  let changed = false;
  if (Array.isArray(value)) {
    for (const entry of value) changed = rewriteAttachmentRefs(entry, rewrites, depth + 1) || changed;
    return changed;
  }
  const record = value as Record<string, unknown>;
  const rewrite = typeof record.id === "string" && isEnvelope(record.wrappedKey) ? rewrites.get(record.id) : undefined;
  if (rewrite) {
    record.id = rewrite.id;
    record.wrappedKey = { v: 1, iv: rewrite.wrappedKey.iv, ct: rewrite.wrappedKey.ct };
    record.sha256 = rewrite.sha256;
    changed = true;
  }
  for (const key of Object.keys(record)) {
    if (key !== "wrappedKey") changed = rewriteAttachmentRefs(record[key], rewrites, depth + 1) || changed;
  }
  return changed;
}

function withRewrittenRefs(plaintext: Uint8Array<ArrayBuffer>, rewrites: Map<string, AttachmentRewrite>) {
  if (rewrites.size === 0) return plaintext;
  let value: unknown;
  try {
    value = JSON.parse(utf8Decode(plaintext));
  } catch {
    return plaintext;
  }
  if (!rewriteAttachmentRefs(value, rewrites)) return plaintext;
  plaintext.fill(0);
  return utf8Encode(JSON.stringify(value));
}

async function reencryptItem(
  item: BackupItem,
  sourceUserId: string,
  backupKey: CryptoKey,
  userId: string,
  vaultKey: CryptoKey,
  rewrites: Map<string, AttachmentRewrite>,
) {
  let plaintext: Uint8Array<ArrayBuffer>;
  try {
    const { iv, ct } = decodeEnvelope(item.envelope);
    plaintext = await decryptRaw(backupKey, iv, ct, itemAad(sourceUserId, item.collection, item.id));
  } catch {
    throw new EntryFailure("decrypt_failed");
  }
  try {
    plaintext = withRewrittenRefs(plaintext, rewrites);
    const { iv, ct } = await encryptRaw(vaultKey, plaintext, itemAad(userId, item.collection, item.id));
    return encodeEnvelope(iv, ct);
  } finally {
    plaintext.fill(0);
  }
}

async function opensWithCurrentKey(attachment: BackupAttachment, userId: string, vaultKey: CryptoKey) {
  try {
    await unwrapKey(attachment.wrappedKey, vaultKey, fileKeyAad(userId, attachment.id));
    return true;
  } catch {
    return false;
  }
}

async function reencryptAttachment(
  attachment: BackupAttachment,
  sourceUserId: string,
  backupKey: CryptoKey,
  userId: string,
  vaultKey: CryptoKey,
  targetId: string,
) {
  let plaintext: Uint8Array<ArrayBuffer>;
  try {
    const source = fromBase64Url(attachment.data);
    if ((await sha256Hex(source)) !== attachment.sha256) throw new EntryFailure("integrity_failed");
    const sourceKey = await unwrapKey(attachment.wrappedKey, backupKey, fileKeyAad(sourceUserId, attachment.id));
    plaintext = await decryptBytes(sourceKey, source, fileAad(sourceUserId, attachment.id));
  } catch (error) {
    if (error instanceof EntryFailure) throw error;
    throw new EntryFailure("decrypt_failed");
  }
  try {
    if (targetId === attachment.id && sourceUserId === userId && (await opensWithCurrentKey(attachment, userId, vaultKey))) {
      return { ciphertext: fromBase64Url(attachment.data), wrappedKey: attachment.wrappedKey, sha256: attachment.sha256, rekeyed: false };
    }
    const fileKey = await generateVaultKey();
    const ciphertext = await encryptBytes(fileKey, plaintext, fileAad(userId, targetId));
    const wrappedKey = await wrapKey(fileKey, vaultKey, fileKeyAad(userId, targetId));
    return { ciphertext, wrappedKey, sha256: await sha256Hex(ciphertext), rekeyed: true };
  } finally {
    plaintext.fill(0);
  }
}

export async function restoreBackup(options: RestoreBackupOptions): Promise<RestoreReport> {
  const { text, password, userId, vaultKey, writer, onProgress } = options;
  const mode = options.mode ?? "skip-existing";
  if (
    typeof userId !== "string" ||
    userId.length === 0 ||
    (mode !== "skip-existing" && mode !== "overwrite") ||
    typeof writer?.writeItem !== "function" ||
    typeof writer?.writeAttachment !== "function"
  ) {
    throw new BackupError("invalid_input");
  }
  if (typeof password !== "string" || password.length === 0) throw new BackupError("wrong_password");

  onProgress?.({ phase: "verifying", done: 0, total: 1 });
  const { file, canonicalBody } = parseBackupText(text);
  const backupKey = await unlockBackup(password, file);
  const macKey = await deriveBackupMacKey(backupKey);
  if (!(await verifyBackupBody(macKey, canonicalBody, file.mac))) throw new BackupError("tampered");
  onProgress?.({ phase: "verifying", done: 1, total: 1 });

  const existingItems = new Set(options.existing?.itemIds ?? []);
  const existingAttachments = new Set(options.existing?.attachmentIds ?? []);
  const deletedAttachments = new Set(options.existing?.deletedAttachmentIds ?? []);
  const failures: BackupEntryFailure[] = [];
  const items: RestoreCounts = { restored: 0, skipped: 0, failed: 0 };
  const attachments: RestoreCounts = { restored: 0, skipped: 0, failed: 0 };

  const rewrites = new Map<string, AttachmentRewrite>();

  onProgress?.({ phase: "attachments", done: 0, total: file.attachments.length });
  for (const [index, attachment] of file.attachments.entries()) {
    const deleted = deletedAttachments.has(attachment.id);
    const exists = !deleted && existingAttachments.has(attachment.id);
    const ownerKept = attachment.itemId !== null && existingItems.has(attachment.itemId);
    if (mode === "skip-existing" && (exists || (deleted && ownerKept))) {
      attachments.skipped++;
    } else {
      try {
        const targetId = deleted ? crypto.randomUUID() : attachment.id;
        const sealed = await reencryptAttachment(attachment, file.userId, backupKey, userId, vaultKey, targetId);
        try {
          await writer.writeAttachment({
            id: targetId,
            itemId: attachment.itemId,
            sizeBytes: attachment.sizeBytes,
            sha256: sealed.sha256,
            wrappedKey: sealed.wrappedKey,
            ciphertext: sealed.ciphertext,
            exists,
            rekeyed: sealed.rekeyed,
          });
        } catch (error) {
          if (isFatalWriteError(error)) throw error;
          throw new EntryFailure(writeFailureReason(error));
        }
        if (sealed.rekeyed) rewrites.set(attachment.id, { id: targetId, wrappedKey: sealed.wrappedKey, sha256: sealed.sha256 });
        existingAttachments.add(targetId);
        attachments.restored++;
      } catch (error) {
        if (isFatalWriteError(error)) throw error;
        attachments.failed++;
        failures.push({
          kind: "attachment",
          id: attachment.id,
          reason: error instanceof EntryFailure ? error.reason : "write_failed",
        });
      }
    }
    onProgress?.({ phase: "attachments", done: index + 1, total: file.attachments.length });
  }

  onProgress?.({ phase: "items", done: 0, total: file.items.length });
  for (const [index, item] of file.items.entries()) {
    const exists = existingItems.has(item.id);
    if (exists && mode === "skip-existing") {
      items.skipped++;
    } else {
      try {
        const envelope = await reencryptItem(item, file.userId, backupKey, userId, vaultKey, rewrites);
        try {
          await writer.writeItem({
            id: item.id,
            collection: item.collection,
            envelope,
            clientUpdatedAt: item.clientUpdatedAt,
            exists,
          });
        } catch (error) {
          if (isFatalWriteError(error)) throw error;
          throw new EntryFailure(writeFailureReason(error));
        }
        existingItems.add(item.id);
        items.restored++;
      } catch (error) {
        if (isFatalWriteError(error)) throw error;
        items.failed++;
        failures.push({ kind: "item", id: item.id, reason: error instanceof EntryFailure ? error.reason : "write_failed" });
      }
    }
    onProgress?.({ phase: "items", done: index + 1, total: file.items.length });
  }

  onProgress?.({ phase: "done", done: 1, total: 1 });
  return {
    summary: summarizeBackup(file),
    items,
    attachments,
    failures,
    complete: failures.length === 0,
  };
}
