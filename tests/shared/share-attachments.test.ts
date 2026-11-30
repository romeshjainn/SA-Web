import { describe, expect, it, vi } from "vitest";
import type { FilesSupabaseClient } from "@/lib/files/attachments";
import { DownloadError } from "@/lib/files/errors";
import { ShareBundleError } from "@/lib/sharing/bundle";
import { ShareRequestError } from "@/lib/sharing/client";
import { VaultSessionError } from "@/lib/vault/errors";
import type { DocumentFile, VaultDocument } from "@/lib/types";
import {
  attachmentRefOf,
  createShareAttachmentFetcher,
  missingAttachmentCount,
  SHARE_CREATE_FALLBACK,
  ShareFileUnavailableError,
  shareErrorMessage,
} from "@/components/shared/share-attachments";

const ref = {
  id: "4d7c3a8e-2b1f-4f6a-9c0d-1e2f3a4b5c6d",
  name: "scan.pdf",
  mime: "application/pdf",
  kind: "pdf",
  sizeBytes: 1200,
  sha256: "a".repeat(64),
  wrappedKey: { v: 1, iv: "aXY", ct: "Y3Q" },
  itemId: "doc-1",
};

const plainFile: DocumentFile = { id: "f-1", name: "scan.pdf", kind: "pdf", sizeKb: 12 };
const withRef = (attachment: unknown) => ({ ...plainFile, attachment }) as DocumentFile;
const doc = { id: "doc-1" } as VaultDocument;
const downloadRef = { id: ref.id, sha256: ref.sha256, sizeBytes: ref.sizeBytes, wrappedKey: ref.wrappedKey };
const flatFile = {
  ...plainFile,
  id: ref.id,
  mime: "application/pdf",
  sizeBytes: ref.sizeBytes,
  sha256: ref.sha256,
  wrappedKey: ref.wrappedKey,
} as DocumentFile;

describe("attachmentRefOf", () => {
  it("accepts a well-formed nested attachment ref", () => {
    expect(attachmentRefOf(withRef(ref))).toEqual(downloadRef);
  });

  it("accepts attachment fields stored directly on the file", () => {
    expect(attachmentRefOf(flatFile)).toEqual(downloadRef);
    expect(attachmentRefOf({ ...flatFile, sha256: undefined })).toBeNull();
  });

  it("rejects files without a ref or with malformed refs", () => {
    expect(attachmentRefOf(plainFile)).toBeNull();
    expect(attachmentRefOf(withRef({ ...ref, id: "not-a-uuid" }))).toBeNull();
    expect(attachmentRefOf(withRef({ ...ref, sha256: "XYZ" }))).toBeNull();
    expect(attachmentRefOf(withRef({ ...ref, sizeBytes: 0 }))).toBeNull();
    expect(attachmentRefOf(withRef({ ...ref, wrappedKey: { v: 2, iv: "a", ct: "b" } }))).toBeNull();
    expect(attachmentRefOf(withRef("string"))).toBeNull();
  });

  it("counts files that cannot be shared", () => {
    expect(missingAttachmentCount([plainFile, withRef(ref), withRef(null)])).toBe(2);
  });
});

describe("createShareAttachmentFetcher", () => {
  const supabase = {} as FilesSupabaseClient;
  const vaultKey = {} as CryptoKey;

  it("downloads and decrypts through the attachments module and reports progress", async () => {
    const bytes = new Uint8Array([37, 80, 68, 70]);
    const download = vi.fn().mockResolvedValue({ bytes, mime: "application/pdf", kind: "pdf" });
    const onFile = vi.fn();
    const fetcher = createShareAttachmentFetcher({ supabase, userId: "u1", vaultKey, onFile, download });
    await expect(fetcher(doc, withRef(ref))).resolves.toBe(bytes);
    await fetcher(doc, withRef(ref));
    expect(download).toHaveBeenCalledWith({ attachment: downloadRef, userId: "u1", supabase, vaultKey });
    expect(onFile.mock.calls).toEqual([[1], [2]]);
  });

  it("refuses files that were never uploaded", async () => {
    const download = vi.fn();
    const fetcher = createShareAttachmentFetcher({ supabase, userId: "u1", vaultKey, download });
    await expect(fetcher(doc, plainFile)).rejects.toBeInstanceOf(ShareFileUnavailableError);
    expect(download).not.toHaveBeenCalled();
  });
});

describe("shareErrorMessage", () => {
  it("passes through fixed user-facing messages", () => {
    expect(shareErrorMessage(new ShareRequestError("rate_limited"))).toMatch(/too quickly/);
    expect(shareErrorMessage(new ShareBundleError("unsupported_file"))).toMatch(/PDF/);
    expect(shareErrorMessage(new DownloadError("network"))).toMatch(/connection/);
    expect(shareErrorMessage(new ShareFileUnavailableError())).toMatch(/uploaded/);
    expect(shareErrorMessage(new VaultSessionError("locked"))).toMatch(/locked/);
  });

  it("never leaks unknown error text", () => {
    expect(shareErrorMessage(new Error("secret token abc"))).toBe(SHARE_CREATE_FALLBACK);
    expect(shareErrorMessage("x", "fallback")).toBe("fallback");
  });
});
