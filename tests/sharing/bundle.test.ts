import { describe, expect, it } from "vitest";
import { encryptJson } from "@/lib/crypto/aead";
import {
  SHARE_BUNDLE_AAD,
  ShareBundleError,
  createShareBundle,
  decryptShareBundle,
  decryptShareFile,
  sanitizeFileName,
  sniffShareMime,
} from "@/lib/sharing/bundle";
import { generateShareKey, importShareKey } from "@/lib/sharing/token";
import type { VaultDocument, DocumentFile } from "@/lib/types";
import { PDF_BYTES, PNG_BYTES, makeDocument } from "./fixtures";

const fetchAttachment = async (_doc: VaultDocument, file: DocumentFile) => (file.kind === "pdf" ? PDF_BYTES : PNG_BYTES);

describe("share bundle", () => {
  it("round-trips documents and files through the fragment key", async () => {
    const shareKey = await generateShareKey();
    const progress: number[] = [];
    const created = await createShareBundle({
      documents: [makeDocument(), makeDocument({ id: "doc-2", type: "pan", title: "PAN", number: "ABCDE1234F", files: [] })],
      key: shareKey.key,
      fetchAttachment,
      now: new Date("2026-11-28T12:00:00Z"),
      onFileEncrypted: (done) => progress.push(done),
    });
    expect(progress).toEqual([1, 2]);
    expect(created.objects).toHaveLength(2);

    const serialized = JSON.stringify(created);
    expect(serialized).not.toContain("Asha");
    expect(serialized).not.toContain("1234 5678 9012");
    expect(serialized).not.toContain("front.png");

    const recipientKey = await importShareKey(shareKey.encoded);
    const bundle = await decryptShareBundle(recipientKey, created.bundle);
    expect(bundle.format).toBe("vault-share");
    expect(bundle.createdAt).toBe("2026-11-28T12:00:00.000Z");
    expect(bundle.documents).toHaveLength(2);

    const [aadhaar, pan] = bundle.documents;
    expect(aadhaar.id).not.toBe("doc-aadhaar");
    expect(aadhaar).toMatchObject({
      type: "aadhaar",
      typeLabel: "Aadhaar",
      title: "Aadhaar card",
      holder: "Asha Verma",
      number: "1234 5678 9012",
      numberLabel: "Aadhaar number",
      issuer: "UIDAI",
      issuedOn: "2019-04-01",
    });
    expect(aadhaar.expiresOn).toBeUndefined();
    expect(aadhaar.details).toEqual([
      { label: "Date of birth", value: "1992-03-14", date: true },
      { label: "Gender", value: "Female" },
      { label: "Address", value: "12 Lake Road, Pune" },
    ]);
    expect(aadhaar.customFields).toEqual([{ label: "Enrolment ID", value: "EN-42" }]);
    expect(aadhaar.files.map((file) => [file.name, file.kind, file.mime, file.size])).toEqual([
      ["front.png", "image", "image/png", PNG_BYTES.length],
      ["scan1.pdf", "pdf", "application/pdf", PDF_BYTES.length],
    ]);
    expect(aadhaar.files[1].pages).toBe(2);
    expect(pan.files).toEqual([]);

    for (const file of aadhaar.files) {
      const object = created.objects.find((entry) => entry.id === file.id);
      expect(object).toBeDefined();
      const plain = await decryptShareFile(recipientKey, file.id, object!.data);
      expect(Array.from(plain)).toEqual(Array.from(file.kind === "pdf" ? PDF_BYTES : PNG_BYTES));
    }
  });

  it("includes only the selected files and fetches nothing else", async () => {
    const { key } = await generateShareKey();
    const fetched: string[] = [];
    const created = await createShareBundle({
      documents: [makeDocument()],
      key,
      fileIds: ["f-scan"],
      fetchAttachment: async (doc, file) => {
        fetched.push(file.id);
        return fetchAttachment(doc, file);
      },
    });
    expect(fetched).toEqual(["f-scan"]);
    expect(created.objects).toHaveLength(1);
    const bundle = await decryptShareBundle(key, created.bundle);
    expect(bundle.documents[0].files.map((file) => file.name)).toEqual(["scan1.pdf"]);

    const none = await createShareBundle({ documents: [makeDocument()], key, fileIds: [], fetchAttachment });
    expect(none.objects).toEqual([]);
  });

  it("never carries vault-only data such as links, tags, ids, notes or unknown values", async () => {
    const { key } = await generateShareKey();
    const source = makeDocument({
      tags: ["secret-tag"],
      favorite: true,
      reminderDays: 30,
      links: [{ collection: "bankAccounts", id: "acct-private" }],
      values: { dob: "1992-03-14", hiddenKey: "not-a-field-of-aadhaar" },
      files: [{ id: "f-front", name: "front.png", kind: "image", sizeKb: 1, sha256: "a".repeat(64), wrappedKey: { v: 1, iv: "wrapped-iv", ct: "wrapped-ct" } }],
    });
    const created = await createShareBundle({ documents: [source], key, fetchAttachment });
    const plain = JSON.stringify(await decryptShareBundle(key, created.bundle));
    for (const leaked of ["secret-tag", "acct-private", "bankAccounts", "not-a-field-of-aadhaar", "doc-aadhaar", "f-front", "wrapped-ct", "aaaaaaaa", "favorite", "reminderDays", "updatedAt"]) {
      expect(plain).not.toContain(leaked);
    }
  });

  it("uses the custom type label for custom documents", async () => {
    const { key } = await generateShareKey();
    const created = await createShareBundle({
      documents: [makeDocument({ type: "custom", customTypeLabel: "  Gym membership  ", files: [] })],
      key,
      fetchAttachment,
    });
    expect((await decryptShareBundle(key, created.bundle)).documents[0].typeLabel).toBe("Gym membership");
  });

  it("can share details without files", async () => {
    const { key } = await generateShareKey();
    const created = await createShareBundle({ documents: [makeDocument()], key, fetchAttachment, includeFiles: false });
    expect(created.objects).toEqual([]);
    expect((await decryptShareBundle(key, created.bundle)).documents[0].files).toEqual([]);
  });

  it("fails with a different key, or with swapped file objects", async () => {
    const owner = await generateShareKey();
    const other = await generateShareKey();
    const created = await createShareBundle({ documents: [makeDocument()], key: owner.key, fetchAttachment });
    await expect(decryptShareBundle(other.key, created.bundle)).rejects.toMatchObject({ code: "decrypt_failed" });

    const [a, b] = created.objects;
    await expect(decryptShareFile(owner.key, a.id, b.data)).rejects.toMatchObject({ code: "decrypt_failed" });
    const tampered = new Uint8Array(a.data);
    tampered[tampered.length - 1] ^= 1;
    await expect(decryptShareFile(owner.key, a.id, tampered)).rejects.toMatchObject({ code: "decrypt_failed" });
  });

  it("rejects decrypted payloads that are not a valid bundle", async () => {
    const raw = await crypto.subtle.importKey("raw", new Uint8Array(32), "AES-GCM", false, ["encrypt", "decrypt"]);
    const env = await encryptJson(raw, { format: "vault-share", version: 2, documents: [] }, SHARE_BUNDLE_AAD);
    await expect(decryptShareBundle(raw, env)).rejects.toMatchObject({ code: "decrypt_failed" });
  });

  it("refuses unsupported files, empty selections and oversized sets", async () => {
    const { key } = await generateShareKey();
    const html = async () => new TextEncoder().encode("<html><script>alert(1)</script></html>");
    await expect(createShareBundle({ documents: [makeDocument()], key, fetchAttachment: html })).rejects.toMatchObject({
      code: "unsupported_file",
    });
    await expect(createShareBundle({ documents: [], key, fetchAttachment })).rejects.toBeInstanceOf(ShareBundleError);
    const many = Array.from({ length: 21 }, (_, index) => makeDocument({ id: `d${index}`, files: [] }));
    await expect(createShareBundle({ documents: many, key, fetchAttachment })).rejects.toMatchObject({ code: "too_many_documents" });
    const files = Array.from({ length: 51 }, (_, index) => ({ id: `f${index}`, name: "a.png", kind: "image" as const, sizeKb: 1 }));
    await expect(createShareBundle({ documents: [makeDocument({ files })], key, fetchAttachment })).rejects.toMatchObject({
      code: "too_many_files",
    });
  });
});

describe("file helpers", () => {
  it("sniffs supported types from magic bytes only", () => {
    const ascii = (value: string) => new TextEncoder().encode(value);
    expect(sniffShareMime(PDF_BYTES)).toBe("application/pdf");
    expect(sniffShareMime(PNG_BYTES)).toBe("image/png");
    expect(sniffShareMime(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(sniffShareMime(ascii("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(sniffShareMime(ascii("GIF89a...."))).toBe("image/gif");
    expect(sniffShareMime(ascii("\0\0\0\x18ftypheic\0\0"))).toBe("image/heic");
    expect(sniffShareMime(ascii("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
    expect(sniffShareMime(new Uint8Array())).toBeNull();
  });

  it("sanitizes download names", () => {
    expect(sanitizeFileName("../../etc/passwd")).toBe("etcpasswd");
    expect(sanitizeFileName('a<b>:"c|?*.pdf')).toBe("abc.pdf");
    expect(sanitizeFileName("\u0000\u001f")).toBe("file");
    expect(sanitizeFileName("x".repeat(300))).toHaveLength(255);
  });
});
