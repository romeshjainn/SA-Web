import { beforeAll, describe, expect, it } from "vitest";
import { createBackup, restoreBackup, readBackupSummary, BackupError, type BackupProgress } from "@/lib/backup";
import { randomId } from "@/lib/crypto/random";
import {
  PASSWORD,
  addAttachment,
  addItem,
  createTestVault,
  decryptRestoredAttachment,
  decryptRestoredItem,
  fetcherFor,
  flipChar,
  memoryWriter,
  mutate,
  type BackupJson,
  type TestVault,
} from "./fixtures";

async function expectBackupError(promise: Promise<unknown>, code: BackupError["code"]) {
  const error = await promise.then(
    () => null,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(BackupError);
  expect((error as BackupError).code).toBe(code);
}

let vault: TestVault;
let text: string;
let itemIds: string[];
let attachmentIds: string[];

beforeAll(async () => {
  vault = await createTestVault();
  const passport = await addItem(vault, "documents", { title: "Passport", number: "X1234567" });
  const card = await addItem(vault, "creditCards", { number: "4111111111111111", cvv: "123" });
  const note = await addItem(vault, "notes", { body: "ünïcödé ✓" });
  itemIds = [passport, card, note];
  attachmentIds = [await addAttachment(vault, passport, 4096), await addAttachment(vault, null, 1)];
  vault.rows.push({ id: "deleted-1", collection: "notes", envelope: null, deleted: true, client_updated_at: null });
  const result = await createBackup({
    userId: vault.userId,
    vaultKey: vault.vaultKey,
    keyring: vault.keyring,
    rows: vault.rows,
    attachments: vault.attachments,
    fetchAttachment: fetcherFor(vault),
  });
  text = result.text;
  expect(result.failures).toEqual([]);
});

describe("createBackup", () => {
  it("writes the contract format with a MAC and no plaintext", async () => {
    const file = JSON.parse(text);
    expect(file.format).toBe("vault-backup");
    expect(file.version).toBe(1);
    expect(file.items).toHaveLength(3);
    expect(file.attachments).toHaveLength(2);
    expect(file.mac).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(file.items.map((i: { id: string }) => i.id)).not.toContain("deleted-1");
    expect(text).not.toContain("4111111111111111");
    expect(text).not.toContain("Passport");
    expect(text).not.toContain(PASSWORD);
  });

  it("summarises without a password", () => {
    const summary = readBackupSummary(text);
    expect(summary.itemCount).toBe(3);
    expect(summary.attachmentCount).toBe(2);
    expect(summary.attachmentBytes).toBe(4097);
    expect(summary.collections).toEqual({ documents: 1, creditCards: 1, notes: 1 });
  });

  it("names the file by date", async () => {
    const result = await createBackup({
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      keyring: vault.keyring,
      rows: [],
      now: new Date("2026-11-28T12:00:00Z"),
    });
    expect(result.filename).toBe("vault-2026-11-28.vaultbackup");
  });

  it("refuses a non-extractable vault key", async () => {
    const raw = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    await expectBackupError(
      createBackup({ userId: vault.userId, vaultKey: raw, keyring: vault.keyring, rows: vault.rows }),
      "vault_key_not_extractable",
    );
  });

  it("rejects attachments without a fetcher and a weak keyring", async () => {
    await expectBackupError(
      createBackup({
        userId: vault.userId,
        vaultKey: vault.vaultKey,
        keyring: vault.keyring,
        rows: [],
        attachments: vault.attachments,
      }),
      "invalid_input",
    );
    await expectBackupError(
      createBackup({
        userId: vault.userId,
        vaultKey: vault.vaultKey,
        keyring: { ...vault.keyring, kdf: { ...vault.kdf, memoryKiB: 1024 } },
        rows: [],
      }),
      "invalid_input",
    );
  });

  it("reports unreadable entries instead of silently dropping them", async () => {
    const foreign = await createTestVault();
    const foreignId = await addItem(foreign, "notes", { body: "x" });
    const [good, bad] = vault.attachments;
    const result = await createBackup({
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      keyring: vault.keyring,
      rows: [...vault.rows, ...foreign.rows],
      attachments: [good, { ...bad, sha256: "0".repeat(64) }, { ...good, id: randomId() }],
      fetchAttachment: async (id) => {
        if (id === good.id || id === bad.id) return vault.blobs.get(id)!;
        throw new Error("404");
      },
    });
    expect(result.summary.itemCount).toBe(3);
    expect(result.summary.attachmentCount).toBe(1);
    expect(result.failures).toEqual([
      { kind: "item", id: foreignId, reason: "decrypt_failed" },
      { kind: "attachment", id: bad.id, reason: "integrity_failed" },
      expect.objectContaining({ kind: "attachment", reason: "fetch_failed" }),
    ]);
  });

  it("reports progress through every phase", async () => {
    const events: BackupProgress[] = [];
    await createBackup({
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      keyring: vault.keyring,
      rows: vault.rows,
      attachments: vault.attachments,
      fetchAttachment: fetcherFor(vault),
      onProgress: (p) => events.push(p),
    });
    expect(events).toContainEqual({ phase: "items", done: 3, total: 3 });
    expect(events).toContainEqual({ phase: "attachments", done: 2, total: 2 });
    expect(events.at(-1)).toEqual({ phase: "done", done: 1, total: 1 });
  });
});

describe("restoreBackup", () => {
  it("round-trips items and attachments into the same vault", async () => {
    const writer = memoryWriter();
    const events: BackupProgress[] = [];
    const report = await restoreBackup({
      text,
      password: PASSWORD,
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      writer,
      onProgress: (p) => events.push(p),
    });
    expect(report.complete).toBe(true);
    expect(report.items).toEqual({ restored: 3, skipped: 0, failed: 0 });
    expect(report.attachments).toEqual({ restored: 2, skipped: 0, failed: 0 });
    for (const id of itemIds) {
      const item = writer.items.get(id)!;
      expect(item.exists).toBe(false);
      expect(item.clientUpdatedAt).toBe("2026-11-01T10:00:00.000Z");
      expect(await decryptRestoredItem(vault.vaultKey, vault.userId, item)).toEqual(vault.plaintexts.get(id));
    }
    for (const id of attachmentIds) {
      const attachment = writer.attachments.get(id)!;
      expect(await decryptRestoredAttachment(vault.vaultKey, vault.userId, attachment)).toEqual(vault.files.get(id));
      expect(attachment.sizeBytes).toBe(vault.files.get(id)!.length);
    }
    expect(writer.attachments.get(attachmentIds[0])!.itemId).toBe(itemIds[0]);
    expect(events[0]).toEqual({ phase: "verifying", done: 0, total: 1 });
    expect(events.at(-1)).toEqual({ phase: "done", done: 1, total: 1 });
  });

  it("re-encrypts into a different account and vault key", async () => {
    const target = await createTestVault("a different master password");
    const writer = memoryWriter();
    const report = await restoreBackup({
      text,
      password: PASSWORD,
      userId: target.userId,
      vaultKey: target.vaultKey,
      writer,
    });
    expect(report.complete).toBe(true);
    for (const id of itemIds) {
      const item = writer.items.get(id)!;
      expect(await decryptRestoredItem(target.vaultKey, target.userId, item)).toEqual(vault.plaintexts.get(id));
      await expect(decryptRestoredItem(vault.vaultKey, vault.userId, item)).rejects.toThrow();
      await expect(decryptRestoredItem(target.vaultKey, vault.userId, item)).rejects.toThrow();
    }
    for (const id of attachmentIds) {
      const attachment = writer.attachments.get(id)!;
      expect(await decryptRestoredAttachment(target.vaultKey, target.userId, attachment)).toEqual(vault.files.get(id));
      await expect(decryptRestoredAttachment(vault.vaultKey, vault.userId, attachment)).rejects.toThrow();
      expect(attachment.sha256).not.toBe(vault.attachments.find((a) => a.id === id)!.sha256);
    }
  });

  it("rejects the wrong password", async () => {
    await expectBackupError(
      restoreBackup({ text, password: "wrong password", userId: vault.userId, vaultKey: vault.vaultKey, writer: memoryWriter() }),
      "wrong_password",
    );
    await expectBackupError(
      restoreBackup({ text, password: "", userId: vault.userId, vaultKey: vault.vaultKey, writer: memoryWriter() }),
      "wrong_password",
    );
  });

  it.each([
    ["an item ciphertext", (f: BackupJson) => (f.items[0].envelope.ct = flipChar(f.items[0].envelope.ct))],
    ["an attachment's data", (f: BackupJson) => (f.attachments[0].data = flipChar(f.attachments[0].data))],
    ["the MAC", (f: BackupJson) => (f.mac = flipChar(f.mac, 5))],
    ["the creation date", (f: BackupJson) => (f.createdAt = "2020-01-01T00:00:00.000Z")],
    ["an item collection", (f: BackupJson) => (f.items[2].collection = "contacts")],
    ["a removed item", (f: BackupJson) => f.items.pop()],
    ["reordered items", (f: BackupJson) => f.items.reverse()],
    ["a removed attachment", (f: BackupJson) => f.attachments.shift()],
  ])("detects tampering with %s", async (_label, fn) => {
    const writer = memoryWriter();
    await expectBackupError(
      restoreBackup({ text: mutate(text, fn), password: PASSWORD, userId: vault.userId, vaultKey: vault.vaultKey, writer }),
      "tampered",
    );
    expect(writer.items.size).toBe(0);
    expect(writer.attachments.size).toBe(0);
  });

  it("treats a tampered wrapped key as a failed unlock", async () => {
    const tampered = mutate(text, (f: BackupJson) => (f.wrappedKey.ct = flipChar(f.wrappedKey.ct)));
    await expectBackupError(
      restoreBackup({ text: tampered, password: PASSWORD, userId: vault.userId, vaultKey: vault.vaultKey, writer: memoryWriter() }),
      "wrong_password",
    );
  });

  it.each([
    ["half", (t: string) => t.slice(0, Math.floor(t.length / 2))],
    ["last byte", (t: string) => t.slice(0, -1)],
    ["empty", () => ""],
  ])("rejects a truncated file (%s)", async (_label, cut) => {
    await expectBackupError(
      restoreBackup({ text: cut(text), password: PASSWORD, userId: vault.userId, vaultKey: vault.vaultKey, writer: memoryWriter() }),
      "corrupted",
    );
  });

  it("rejects files that are not Vault backups or are malformed", async () => {
    const base = { password: PASSWORD, userId: vault.userId, vaultKey: vault.vaultKey, writer: memoryWriter() };
    await expectBackupError(restoreBackup({ ...base, text: "[1,2]" }), "unsupported_format");
    await expectBackupError(restoreBackup({ ...base, text: '{"format":"other"}' }), "unsupported_format");
    await expectBackupError(restoreBackup({ ...base, text: mutate(text, (f) => (f.version = 2)) }), "unsupported_version");
    await expectBackupError(restoreBackup({ ...base, text: mutate(text, (f) => (f.extra = true)) }), "invalid_format");
    await expectBackupError(
      restoreBackup({ ...base, text: mutate(text, (f: BackupJson) => f.items.push(f.items[0])) }),
      "invalid_format",
    );
    await expectBackupError(
      restoreBackup({ ...base, text: mutate(text, (f: BackupJson) => (f.kdf.memoryKiB = 1024)) }),
      "invalid_format",
    );
    await expectBackupError(
      restoreBackup({ ...base, text: mutate(text, (f: BackupJson) => (f.items[0].collection = "secrets")) }),
      "invalid_format",
    );
  });

  it("skips ids that already exist and never duplicates", async () => {
    const writer = memoryWriter();
    const first = await restoreBackup({
      text,
      password: PASSWORD,
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      existing: { itemIds: [itemIds[0]], attachmentIds: [attachmentIds[1]] },
      writer,
    });
    expect(first.items).toEqual({ restored: 2, skipped: 1, failed: 0 });
    expect(first.attachments).toEqual({ restored: 1, skipped: 1, failed: 0 });
    expect(writer.items.has(itemIds[0])).toBe(false);

    const second = await restoreBackup({
      text,
      password: PASSWORD,
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      existing: { itemIds: [itemIds[0], ...writer.items.keys()], attachmentIds: [attachmentIds[1], ...writer.attachments.keys()] },
      writer,
    });
    expect(second.items).toEqual({ restored: 0, skipped: 3, failed: 0 });
    expect(second.attachments).toEqual({ restored: 0, skipped: 2, failed: 0 });
    expect(writer.items.size).toBe(2);
  });

  it("overwrites existing ids when asked, flagging them as existing", async () => {
    const writer = memoryWriter();
    const report = await restoreBackup({
      text,
      password: PASSWORD,
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      existing: { itemIds: [itemIds[1]], attachmentIds: [attachmentIds[0]] },
      mode: "overwrite",
      writer,
    });
    expect(report.items).toEqual({ restored: 3, skipped: 0, failed: 0 });
    expect(writer.items.get(itemIds[1])!.exists).toBe(true);
    expect(writer.items.get(itemIds[0])!.exists).toBe(false);
    expect(writer.attachments.get(attachmentIds[0])!.exists).toBe(true);
  });

  it("continues past write failures and reports them", async () => {
    const writer = memoryWriter(new Set([itemIds[1], attachmentIds[0]]), "insert failed: VAULT_QUOTA_EXCEEDED");
    const report = await restoreBackup({ text, password: PASSWORD, userId: vault.userId, vaultKey: vault.vaultKey, writer });
    expect(report.complete).toBe(false);
    expect(report.items).toEqual({ restored: 2, skipped: 0, failed: 1 });
    expect(report.attachments).toEqual({ restored: 1, skipped: 0, failed: 1 });
    expect(report.failures).toEqual([
      { kind: "attachment", id: attachmentIds[0], reason: "quota_exceeded" },
      { kind: "item", id: itemIds[1], reason: "quota_exceeded" },
    ]);

    const generic = await restoreBackup({
      text,
      password: PASSWORD,
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      writer: memoryWriter(new Set([itemIds[2]])),
    });
    expect(generic.failures).toEqual([{ kind: "item", id: itemIds[2], reason: "write_failed" }]);
  });

  it("never puts secrets in error messages", async () => {
    const error = await restoreBackup({
      text: mutate(text, (f) => (f.mac = flipChar(f.mac, 3))),
      password: PASSWORD,
      userId: vault.userId,
      vaultKey: vault.vaultKey,
      writer: memoryWriter(),
    }).then(
      () => null,
      (e: unknown) => e as Error,
    );
    expect(error).toBeInstanceOf(BackupError);
    expect(error!.message).not.toContain(PASSWORD);
    expect(error!.message).not.toContain(vault.userId);
  });
});
