import { beforeEach, describe, expect, it } from "vitest";
import {
  deleteAttachment,
  downloadAttachment,
  downloadAttachmentCiphertext,
  replaceAttachment,
  storeEncryptedAttachment,
  uploadAttachment,
} from "@/lib/files/attachments";
import { attachmentCacheFromSyncEngine } from "@/lib/files/cache";
import { ciphertextSize, encryptAttachment } from "@/lib/files/crypto";
import { StorageFullError } from "@/lib/files/errors";
import type { TransferProgress } from "@/lib/files/types";
import { randomId } from "@/lib/crypto/random";
import {
  bytesWith,
  createFakeBackend,
  createFakeTransport,
  makeFile,
  memoryCache,
  noSleep,
  PDF_HEADER,
  pngFile,
  testVaultKey,
  USER_ID,
  type FakeBackend,
  type FakeTransport,
} from "./fixtures";

let backend: FakeBackend;
let transport: FakeTransport;
let vaultKey: CryptoKey;

function common() {
  return { userId: USER_ID, supabase: backend.supabase, transport, retry: noSleep };
}

beforeEach(async () => {
  backend = createFakeBackend();
  transport = createFakeTransport(backend);
  vaultKey = await testVaultKey();
});

describe("offline queue", () => {
  const offline = (value: boolean) => Object.defineProperty(navigator, "onLine", { configurable: true, value: !value });

  it("queues only ciphertext while offline and removes it again without the network", async () => {
    const queued = new Map<string, Uint8Array>();
    const queue = {
      put: async (upload: { id: string; ciphertext: Uint8Array }) => Boolean(queued.set(upload.id, upload.ciphertext)),
      remove: async (id: string) => queued.delete(id),
    };
    offline(true);
    try {
      const ref = await uploadAttachment({ ...common(), file: pngFile(4096), vaultKey, queue });
      expect(backend.signedUploads).toEqual([]);
      expect(Buffer.from(queued.get(ref.id)!).includes(Buffer.from("PNG"))).toBe(false);
      await deleteAttachment({ ...common(), attachmentId: ref.id, queue });
      expect(queued.size).toBe(0);
    } finally {
      offline(false);
    }
  });

  it("uploads directly while offline mode is off", async () => {
    const queue = { put: async () => false, remove: async () => false };
    const ref = await uploadAttachment({ ...common(), file: pngFile(4096), vaultKey, queue });
    expect(backend.rows.has(ref.id)).toBe(true);
  });
});

describe("uploadAttachment", () => {
  it("encrypts, uploads to <uid>/<id>, inserts the row and reports progress", async () => {
    const progress: TransferProgress[] = [];
    const ref = await uploadAttachment({ ...common(), file: pngFile(4096), vaultKey, itemId: "doc-1", onProgress: (p) => progress.push(p) });

    const path = `${USER_ID}/${ref.id}`;
    expect(backend.signedUploads).toEqual([path]);
    const stored = backend.objects.get(path)!;
    expect(stored.length).toBe(ciphertextSize(4096));
    expect(Buffer.from(stored).includes(Buffer.from("PNG"))).toBe(false);
    expect(backend.rows.get(ref.id)).toMatchObject({ user_id: USER_ID, item_id: "doc-1", size_bytes: 4096, sha256: ref.sha256 });
    expect(ref).toMatchObject({ name: "scan.png", mime: "image/png", kind: "image", sizeBytes: 4096, itemId: "doc-1" });
    expect(progress.map((p) => p.phase)).toEqual(expect.arrayContaining(["validating", "encrypting", "uploading", "saving"]));
    const uploads = progress.filter((p) => p.phase === "uploading");
    expect(uploads.at(-1)).toMatchObject({ loaded: stored.length, total: stored.length });
  });

  it("retries transient PUT failures then succeeds", async () => {
    transport.putScript = ["network", 503];
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    expect(transport.putCalls).toBe(3);
    expect(backend.rows.has(ref.id)).toBe(true);
  });

  it("retries a failed signed-URL request", async () => {
    backend.signUploadFailures = [{ message: "Bad gateway", status: 502 }];
    await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    expect(backend.signedUploads).toHaveLength(1);
  });

  it("gives up after the retry budget with a network UploadError and removes the object", async () => {
    transport.putScript = ["network", "network", "network", "network"];
    await expect(uploadAttachment({ ...common(), file: pngFile(), vaultKey })).rejects.toMatchObject({ name: "UploadError", code: "network" });
    expect(transport.putCalls).toBe(4);
    expect(backend.removed).toHaveLength(1);
    expect(backend.rows.size).toBe(0);
  });

  it("does not retry a rejected upload", async () => {
    transport.putScript = [403];
    await expect(uploadAttachment({ ...common(), file: pngFile(), vaultKey })).rejects.toMatchObject({ code: "rejected" });
    expect(transport.putCalls).toBe(1);
  });

  it("maps VAULT_QUOTA_EXCEEDED to StorageFullError and cleans up the orphaned object", async () => {
    backend.insertFailures = [{ error: { message: "VAULT_QUOTA_EXCEEDED", code: "P0001" }, status: 400 }];
    const error = await uploadAttachment({ ...common(), file: pngFile(), vaultKey }).catch((e) => e);
    expect(error).toBeInstanceOf(StorageFullError);
    expect(error.code).toBe("quota_exceeded");
    expect(backend.calls.inserts).toBe(1);
    expect(backend.objects.size).toBe(0);
    expect(backend.removed).toHaveLength(1);
  });

  it("removes the object when the row insert is rejected", async () => {
    backend.insertFailures = [{ error: { message: "new row violates row-level security policy", code: "42501" }, status: 403 }];
    await expect(uploadAttachment({ ...common(), file: pngFile(), vaultKey })).rejects.toMatchObject({ name: "UploadError", code: "rejected" });
    expect(backend.objects.size).toBe(0);
  });

  it("treats a retried insert whose first response was lost as success", async () => {
    backend.insertFailures = [{ error: { message: "commit-then-fail", code: "" }, status: 0 }];
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    expect(backend.calls.inserts).toBe(2);
    expect(backend.rows.get(ref.id)?.sha256).toBe(ref.sha256);
    expect(backend.objects.size).toBe(1);
  });

  it("still cleans up if orphan removal needs a retry", async () => {
    backend.insertFailures = [{ error: { message: "VAULT_QUOTA_EXCEEDED", code: "P0001" }, status: 400 }];
    backend.removeFailures = [{ message: "unavailable", status: 503 }];
    await expect(uploadAttachment({ ...common(), file: pngFile(), vaultKey })).rejects.toBeInstanceOf(StorageFullError);
    expect(backend.objects.size).toBe(0);
  });

  it("rejects invalid files without touching the network", async () => {
    const txt = makeFile(new Uint8Array(Buffer.from("just text")), "notes.txt", "text/plain");
    await expect(uploadAttachment({ ...common(), file: txt, vaultKey })).rejects.toMatchObject({ name: "FileValidationError" });
    expect(backend.signedUploads).toHaveLength(0);
  });

  it("aborts with UploadError(aborted) and leaves nothing behind", async () => {
    const controller = new AbortController();
    const original = transport.put;
    transport.put = async (url, body, options) => {
      controller.abort();
      return original(url, body, options);
    };
    await expect(uploadAttachment({ ...common(), file: pngFile(), vaultKey, signal: controller.signal })).rejects.toMatchObject({ code: "aborted" });
    expect(backend.rows.size).toBe(0);
    expect(backend.objects.size).toBe(0);
  });

  it("writes the ciphertext to the offline cache when provided", async () => {
    const cache = memoryCache();
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey, cache });
    expect(cache.map.get(ref.id)).toEqual(backend.objects.get(`${USER_ID}/${ref.id}`));
  });
});

describe("downloadAttachment", () => {
  it("downloads, verifies and decrypts with progress", async () => {
    const original = bytesWith(PDF_HEADER, 3000, 9);
    const ref = await uploadAttachment({ ...common(), file: makeFile(original, "a.pdf", "application/pdf"), vaultKey });
    const progress: TransferProgress[] = [];
    const result = await downloadAttachment({ ...common(), attachment: ref, vaultKey, onProgress: (p) => progress.push(p) });
    expect(result.mime).toBe("application/pdf");
    expect(result.bytes).toEqual(original);
    expect(progress.map((p) => p.phase)).toEqual(expect.arrayContaining(["downloading", "verifying", "decrypting"]));
  });

  it("throws IntegrityError when the stored ciphertext was modified", async () => {
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    transport.tamper = (bytes) => {
      bytes[30] ^= 0xff;
      return bytes;
    };
    await expect(downloadAttachment({ ...common(), attachment: ref, vaultKey })).rejects.toMatchObject({ name: "IntegrityError", code: "hash_mismatch" });
  });

  it("throws IntegrityError when the server returns extra bytes", async () => {
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    transport.tamper = (bytes) => new Uint8Array([...bytes, 1]);
    await expect(downloadAttachment({ ...common(), attachment: ref, vaultKey })).rejects.toMatchObject({ code: "size_mismatch" });
  });

  it("throws IntegrityError when the server swaps in another user's-style row hash", async () => {
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    await expect(
      downloadAttachment({ ...common(), attachment: { ...ref, sha256: "0".repeat(64) }, vaultKey }),
    ).rejects.toMatchObject({ name: "IntegrityError" });
  });

  it("retries transient download failures", async () => {
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    transport.getScript = ["network", 500];
    await downloadAttachment({ ...common(), attachment: ref, vaultKey });
    expect(transport.getCalls).toBe(3);
  });

  it("reports not_found for a missing object without retrying", async () => {
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    backend.objects.clear();
    await expect(downloadAttachment({ ...common(), attachment: ref, vaultKey })).rejects.toMatchObject({ name: "DownloadError", code: "not_found" });
    expect(transport.getCalls).toBe(0);
  });

  it("serves from the offline cache without the network and repairs a corrupt cache entry", async () => {
    const cache = memoryCache();
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey, cache });
    await downloadAttachment({ ...common(), attachment: ref, vaultKey, cache });
    expect(transport.getCalls).toBe(0);

    const corrupt = new Uint8Array(cache.map.get(ref.id)!);
    corrupt[20] ^= 1;
    cache.map.set(ref.id, corrupt);
    await downloadAttachment({ ...common(), attachment: ref, vaultKey, cache });
    expect(transport.getCalls).toBe(1);
    expect(cache.map.get(ref.id)).toEqual(backend.objects.get(`${USER_ID}/${ref.id}`));
  });

  it("downloads once for simultaneous callers, and survives one of them aborting", async () => {
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    const controller = new AbortController();
    const aborted = downloadAttachment({ ...common(), attachment: ref, vaultKey, signal: controller.signal, onProgress: () => controller.abort() });
    const kept = downloadAttachment({ ...common(), attachment: ref, vaultKey });
    await expect(aborted).rejects.toMatchObject({ name: "DownloadError", code: "aborted" });
    expect((await kept).mime).toBe("image/png");
    expect(transport.getCalls).toBe(1);
  });

  it("downloadAttachmentCiphertext returns verified ciphertext", async () => {
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    const ct = await downloadAttachmentCiphertext({ ...common(), attachment: ref });
    expect(ct).toEqual(backend.objects.get(`${USER_ID}/${ref.id}`));
  });
});

describe("storeEncryptedAttachment", () => {
  it("stores pre-encrypted ciphertext under a caller-chosen id", async () => {
    const id = randomId();
    const enc = await encryptAttachment({ bytes: bytesWith(PDF_HEADER, 100), userId: USER_ID, attachmentId: id, vaultKey });
    await storeEncryptedAttachment({ ...common(), id, sizeBytes: 100, sha256: enc.sha256, wrappedKey: enc.wrappedKey, ciphertext: enc.ciphertext });
    expect(backend.rows.get(id)).toMatchObject({ size_bytes: 100, sha256: enc.sha256 });
  });

  it("refuses ciphertext whose length does not match the declared size", async () => {
    const id = randomId();
    const enc = await encryptAttachment({ bytes: bytesWith(PDF_HEADER, 100), userId: USER_ID, attachmentId: id, vaultKey });
    await expect(
      storeEncryptedAttachment({ ...common(), id, sizeBytes: 99, sha256: enc.sha256, wrappedKey: enc.wrappedKey, ciphertext: enc.ciphertext }),
    ).rejects.toMatchObject({ name: "IntegrityError" });
    expect(backend.signedUploads).toHaveLength(0);
  });
});

describe("deleteAttachment / replaceAttachment", () => {
  it("marks the row deleted, removes the object and evicts the cache", async () => {
    const cache = memoryCache();
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey, cache });
    backend.updateFailures = [{ error: { message: "fetch failed", code: "" }, status: 0 }];
    await deleteAttachment({ ...common(), attachmentId: ref.id, cache });
    expect(backend.calls.updates).toBe(2);
    expect(backend.rows.get(ref.id)?.deleted).toBe(true);
    expect(backend.objects.size).toBe(0);
    expect(cache.map.has(ref.id)).toBe(false);
  });

  it("throws DeleteError when the row update is rejected", async () => {
    const ref = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    backend.updateFailures = [{ error: { message: "permission denied", code: "42501" }, status: 403 }];
    await expect(deleteAttachment({ ...common(), attachmentId: ref.id })).rejects.toMatchObject({ name: "DeleteError", code: "server" });
    expect(backend.objects.size).toBe(1);
  });

  it("replaces by uploading the new file then deleting the previous one", async () => {
    const first = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    const { attachment, previousDeleted } = await replaceAttachment({
      ...common(),
      file: makeFile(bytesWith(PDF_HEADER, 200), "new.pdf"),
      vaultKey,
      previousId: first.id,
    });
    expect(previousDeleted).toBe(true);
    expect(attachment.id).not.toBe(first.id);
    expect(backend.rows.get(first.id)?.deleted).toBe(true);
    expect(backend.objects.has(`${USER_ID}/${attachment.id}`)).toBe(true);
    expect(backend.objects.has(`${USER_ID}/${first.id}`)).toBe(false);
  });

  it("keeps the previous file and drops the new upload when cancelled as the upload finishes", async () => {
    const first = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    const controller = new AbortController();
    const replacing = replaceAttachment({
      ...common(),
      file: makeFile(bytesWith(PDF_HEADER, 200), "new.pdf"),
      vaultKey,
      previousId: first.id,
      signal: controller.signal,
      onProgress: (progress) => {
        if (progress.phase === "saving" && progress.loaded === 1) controller.abort();
      },
    });
    await expect(replacing).rejects.toMatchObject({ name: "UploadError", code: "aborted" });
    expect(backend.rows.get(first.id)?.deleted).toBe(false);
    expect(backend.objects.has(`${USER_ID}/${first.id}`)).toBe(true);
    const added = [...backend.rows.values()].filter((row) => row.id !== first.id);
    expect(added).toHaveLength(1);
    expect(added[0].deleted).toBe(true);
    expect(backend.objects.has(`${USER_ID}/${added[0].id}`)).toBe(false);
  });

  it("keeps the new attachment when deleting the previous one fails", async () => {
    const first = await uploadAttachment({ ...common(), file: pngFile(), vaultKey });
    backend.updateFailures = [{ error: { message: "denied", code: "42501" }, status: 403 }];
    const result = await replaceAttachment({ ...common(), file: pngFile(), vaultKey, previousId: first.id });
    expect(result.previousDeleted).toBe(false);
    expect(backend.rows.has(result.attachment.id)).toBe(true);
  });
});

describe("attachmentCacheFromSyncEngine", () => {
  it("delegates to the sync engine, which applies the offline-mode gate", async () => {
    const stored = new Map<string, Uint8Array>();
    let offline = false;
    const cache = attachmentCacheFromSyncEngine({
      cacheAttachment: async (id, data) => {
        if (!offline) return false;
        stored.set(id, data);
        return true;
      },
      getCachedAttachment: async (id) => stored.get(id) ?? null,
      removeCachedAttachment: async (id) => void stored.delete(id),
    });
    await cache.put("a", new Uint8Array([1]));
    expect(await cache.get("a")).toBeNull();
    offline = true;
    await cache.put("a", new Uint8Array([1, 2, 3]));
    expect(await cache.get("a")).toEqual(new Uint8Array([1, 2, 3]));
    await cache.delete("a");
    expect(await cache.get("a")).toBeNull();
  });
});
