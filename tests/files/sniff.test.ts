import { describe, expect, it } from "vitest";
import { FileValidationError } from "@/lib/files/errors";
import {
  declaredTypeMatches,
  isBrowserPreviewable,
  MAX_ATTACHMENT_BYTES,
  safeFileName,
  sniffBytes,
  validateAttachmentFile,
  validateSize,
} from "@/lib/files/sniff";
import { bytesWith, JPEG_HEADER, makeFile, PDF_HEADER, PNG_HEADER } from "./fixtures";

const ascii = (s: string) => [...Buffer.from(s, "latin1")];

function ftyp(major: string, compatible: string[] = []): number[] {
  const size = 16 + compatible.length * 4;
  return [0, 0, 0, size, ...ascii("ftyp"), ...ascii(major), 0, 0, 0, 0, ...compatible.flatMap(ascii)];
}

describe("sniffBytes", () => {
  it.each([
    ["pdf", PDF_HEADER, "application/pdf", "pdf"],
    ["png", PNG_HEADER, "image/png", "image"],
    ["jpeg", JPEG_HEADER, "image/jpeg", "image"],
    ["gif87a", ascii("GIF87a"), "image/gif", "image"],
    ["gif89a", ascii("GIF89a"), "image/gif", "image"],
    ["webp lossy", [...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WEBPVP8 ")], "image/webp", "image"],
    ["webp lossless", [...ascii("RIFF"), 1, 2, 3, 4, ...ascii("WEBPVP8L")], "image/webp", "image"],
    ["heic", ftyp("heic", ["mif1", "heic"]), "image/heic", "image"],
    ["heif mif1 with heic brand", ftyp("mif1", ["heic"]), "image/heic", "image"],
    ["generic heif", ftyp("mif1", ["mif1"]), "image/heif", "image"],
  ])("detects %s", (_label, header, mime, kind) => {
    expect(sniffBytes(bytesWith(header as number[]))).toMatchObject({ mime, kind });
  });

  it.each([
    ["empty", []],
    ["plain text", ascii("hello world, not a file")],
    ["zip", [0x50, 0x4b, 0x03, 0x04]],
    ["exe", ascii("MZ")],
    ["html", ascii("<!doctype html><script>")],
    ["svg", ascii("<svg xmlns=")],
    ["truncated png", PNG_HEADER.slice(0, 5)],
    ["riff that is not webp", [...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WAVEfmt ")]],
    ["avif", ftyp("avif", ["mif1", "avif"])],
    ["mp4", ftyp("isom", ["mp41"])],
    ["pdf not at offset 0", [0x20, ...PDF_HEADER]],
  ])("rejects %s", (_label, header) => {
    expect(sniffBytes(new Uint8Array(header as number[]))).toBeNull();
  });
});

describe("declaredTypeMatches", () => {
  it("accepts matching or generic declarations", () => {
    expect(declaredTypeMatches("image/png", "image/png", "a.png")).toBe(true);
    expect(declaredTypeMatches("image/png", "", "a.png")).toBe(true);
    expect(declaredTypeMatches("image/png", "application/octet-stream", "scan")).toBe(true);
    expect(declaredTypeMatches("image/jpeg", "image/jpg", "photo.JPG")).toBe(true);
    expect(declaredTypeMatches("image/heic", "", "IMG_0001.HEIC")).toBe(true);
  });

  it("rejects mismatched mime or extension", () => {
    expect(declaredTypeMatches("image/png", "application/pdf", "a.png")).toBe(false);
    expect(declaredTypeMatches("application/pdf", "", "invoice.exe")).toBe(false);
    expect(declaredTypeMatches("image/png", "", "photo.jpg")).toBe(false);
    expect(declaredTypeMatches("image/png", "text/html", "a.png")).toBe(false);
  });
});

describe("validateSize", () => {
  it("enforces 1 byte to 25 MiB", () => {
    expect(() => validateSize(0)).toThrow(FileValidationError);
    expect(() => validateSize(MAX_ATTACHMENT_BYTES + 1)).toThrow(expect.objectContaining({ code: "too_large" }));
    expect(() => validateSize(MAX_ATTACHMENT_BYTES)).not.toThrow();
  });
});

describe("validateAttachmentFile", () => {
  it("returns detected type and a safe name", async () => {
    const result = await validateAttachmentFile(makeFile(bytesWith(PDF_HEADER, 500), "Passport.pdf", "application/pdf"));
    expect(result).toEqual({ mime: "application/pdf", kind: "pdf", extension: "pdf", size: 500, name: "Passport.pdf" });
  });

  it("ignores a lying extension-only claim", async () => {
    const fake = makeFile(new Uint8Array(Buffer.from("<script>alert(1)</script>")), "evil.png", "image/png");
    await expect(validateAttachmentFile(fake)).rejects.toMatchObject({ code: "unsupported_type" });
  });

  it("rejects content that does not match the declared type", async () => {
    const pngAsPdf = makeFile(bytesWith(PNG_HEADER), "doc.pdf", "application/pdf");
    await expect(validateAttachmentFile(pngAsPdf)).rejects.toMatchObject({ name: "FileValidationError", code: "type_mismatch" });
  });

  it("rejects empty and oversized files before reading", async () => {
    await expect(validateAttachmentFile(makeFile(new Uint8Array(0), "a.png"))).rejects.toMatchObject({ code: "empty" });
    const huge = { size: MAX_ATTACHMENT_BYTES + 1, type: "image/png", name: "a.png", slice: () => { throw new Error("read"); } };
    await expect(validateAttachmentFile(huge as unknown as File)).rejects.toMatchObject({ code: "too_large" });
  });
});

describe("helpers", () => {
  it("strips path and control characters from names", () => {
    expect(safeFileName("C:\\fakepath\\scan\u202e.png", "png")).toBe("scan.png");
    expect(safeFileName("  ", "pdf")).toBe("file.pdf");
  });

  it("marks HEIC as not browser-previewable", () => {
    expect(isBrowserPreviewable("image/heic")).toBe(false);
    expect(isBrowserPreviewable("image/png")).toBe(true);
  });
});
