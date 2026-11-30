import { beforeAll, describe, expect, it } from "vitest";
import { createBackup, restoreBackup } from "@/lib/backup";
import { fileAad, fileKeyAad } from "@/lib/crypto/aad";
import { decryptBytes, sha256Hex } from "@/lib/crypto/aead";
import { unwrapKey } from "@/lib/crypto/keys";
import type { Envelope } from "@/lib/crypto/types";
import {
  PASSWORD,
  addAttachment,
  addItem,
  createTestVault,
  decryptRestoredItem,
  fetcherFor,
  memoryWriter,
  type TestVault,
} from "./fixtures";

type FileRef = { id: string; name: string; sizeBytes: number; sha256: string; wrappedKey: Envelope };
type DocumentPlain = { v: 1; data: { id: string; title: string; files: FileRef[] }; createdAt: string };
type VehiclePlain = { v: 1; data: { id: string; documents: { id: string; file: FileRef }[] }; createdAt: string };

let source: TestVault;
let text: string;
let docId: string;
let vehicleId: string;
let docFileId: string;
let vehicleFileId: string;

function refFor(vault: TestVault, id: string, name: string): FileRef {
  const row = vault.attachments.find((a) => a.id === id)!;
  return { id, name, sizeBytes: row.size_bytes, sha256: row.sha256, wrappedKey: row.wrapped_key };
}

beforeAll(async () => {
  source = await createTestVault();
  docId = "doc-1";
  vehicleId = "veh-1";
  docFileId = await addAttachment(source, docId, 3000);
  vehicleFileId = await addAttachment(source, vehicleId, 1500);
  await addItem(
    source,
    "documents",
    { v: 1, data: { id: docId, title: "Passport", files: [refFor(source, docFileId, "scan.pdf")] }, createdAt: "2026-11-01T10:00:00.000Z" },
    docId,
  );
  await addItem(
    source,
    "vehicles",
    {
      v: 1,
      data: { id: vehicleId, documents: [{ id: "vd-1", file: refFor(source, vehicleFileId, "rc.pdf") }] },
      createdAt: "2026-11-01T10:00:00.000Z",
    },
    vehicleId,
  );
  const result = await createBackup({
    userId: source.userId,
    vaultKey: source.vaultKey,
    keyring: source.keyring,
    rows: source.rows,
    attachments: source.attachments,
    fetchAttachment: fetcherFor(source),
  });
  expect(result.failures).toEqual([]);
  text = result.text;
});

async function expectRefOpens(vault: TestVault, ref: FileRef, ciphertext: Uint8Array, plaintext: Uint8Array) {
  expect(await sha256Hex(ciphertext)).toBe(ref.sha256);
  const fileKey = await unwrapKey(ref.wrappedKey, vault.vaultKey, fileKeyAad(vault.userId, ref.id));
  expect(await decryptBytes(fileKey, ciphertext, fileAad(vault.userId, ref.id))).toEqual(plaintext);
}

describe("restoreBackup attachment references", () => {
  it("rewrites file references inside items when files are re-keyed for another account", async () => {
    const target = await createTestVault("another master password");
    const writer = memoryWriter();
    const report = await restoreBackup({ text, password: PASSWORD, userId: target.userId, vaultKey: target.vaultKey, writer });
    expect(report.complete).toBe(true);

    const doc = (await decryptRestoredItem(target.vaultKey, target.userId, writer.items.get(docId)!)) as DocumentPlain;
    const docFile = writer.attachments.get(docFileId)!;
    expect(doc.data.files[0].wrappedKey).toEqual(docFile.wrappedKey);
    expect(doc.data.files[0].name).toBe("scan.pdf");
    expect(doc.data.title).toBe("Passport");
    await expectRefOpens(target, doc.data.files[0], docFile.ciphertext, source.files.get(docFileId)!);

    const vehicle = (await decryptRestoredItem(target.vaultKey, target.userId, writer.items.get(vehicleId)!)) as VehiclePlain;
    const vehicleFile = writer.attachments.get(vehicleFileId)!;
    expect(vehicle.data.documents[0].id).toBe("vd-1");
    await expectRefOpens(target, vehicle.data.documents[0].file, vehicleFile.ciphertext, source.files.get(vehicleFileId)!);
  });

  it("keeps the original ciphertext and key when restoring into the same vault", async () => {
    const writer = memoryWriter();
    const report = await restoreBackup({ text, password: PASSWORD, userId: source.userId, vaultKey: source.vaultKey, writer });
    expect(report.complete).toBe(true);
    const original = source.attachments.find((a) => a.id === docFileId)!;
    const restored = writer.attachments.get(docFileId)!;
    expect(restored.sha256).toBe(original.sha256);
    expect(restored.wrappedKey).toEqual(original.wrapped_key);
    expect(restored.ciphertext).toEqual(source.blobs.get(docFileId));

    const doc = (await decryptRestoredItem(source.vaultKey, source.userId, writer.items.get(docId)!)) as DocumentPlain;
    expect(doc).toEqual(source.plaintexts.get(docId));
    await expectRefOpens(source, doc.data.files[0], restored.ciphertext, source.files.get(docFileId)!);
  });

  it("brings back a deleted document's files under new ids that the restored document opens", async () => {
    for (const mode of ["skip-existing", "overwrite"] as const) {
      const writer = memoryWriter();
      const report = await restoreBackup({
        text,
        password: PASSWORD,
        userId: source.userId,
        vaultKey: source.vaultKey,
        mode,
        existing: { itemIds: [vehicleId], attachmentIds: [vehicleFileId], deletedAttachmentIds: [docFileId] },
        writer,
      });
      expect(report.complete).toBe(true);
      expect(writer.attachments.has(docFileId)).toBe(false);
      const [restored] = [...writer.attachments.values()].filter((attachment) => attachment.itemId === docId);
      expect(restored.id).not.toBe(docFileId);
      expect(restored.exists).toBe(false);
      expect(restored.rekeyed).toBe(true);

      const doc = (await decryptRestoredItem(source.vaultKey, source.userId, writer.items.get(docId)!)) as DocumentPlain;
      expect(doc.data.files[0]).toMatchObject({ id: restored.id, name: "scan.pdf", sha256: restored.sha256, wrappedKey: restored.wrappedKey });
      await expectRefOpens(source, doc.data.files[0], restored.ciphertext, source.files.get(docFileId)!);
    }
  });

  it("skips a deleted file whose item is kept when not overwriting", async () => {
    const writer = memoryWriter();
    const report = await restoreBackup({
      text,
      password: PASSWORD,
      userId: source.userId,
      vaultKey: source.vaultKey,
      existing: { itemIds: [docId, vehicleId], attachmentIds: [vehicleFileId], deletedAttachmentIds: [docFileId] },
      writer,
    });
    expect(report.attachments).toEqual({ restored: 0, skipped: 2, failed: 0 });
    expect(writer.attachments.size).toBe(0);
    expect(writer.items.size).toBe(0);
  });

  it("leaves references alone for files whose write failed", async () => {
    const target = await createTestVault("another master password");
    const writer = memoryWriter(new Set([docFileId]));
    const report = await restoreBackup({ text, password: PASSWORD, userId: target.userId, vaultKey: target.vaultKey, writer });
    expect(report.attachments).toEqual({ restored: 1, skipped: 0, failed: 1 });
    const doc = (await decryptRestoredItem(target.vaultKey, target.userId, writer.items.get(docId)!)) as DocumentPlain;
    expect(doc.data.files[0]).toEqual(refFor(source, docFileId, "scan.pdf"));
  });
});
