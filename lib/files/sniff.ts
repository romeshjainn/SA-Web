import { FileValidationError } from "./errors";

export const MAX_ATTACHMENT_BYTES = 25 * 1024 * 1024;
export const SNIFF_BYTES = 256;

export type AttachmentKind = "pdf" | "image";

export type AttachmentMime =
  | "application/pdf"
  | "image/png"
  | "image/jpeg"
  | "image/webp"
  | "image/gif"
  | "image/heic"
  | "image/heif";

export type SniffResult = {
  mime: AttachmentMime;
  kind: AttachmentKind;
  extension: string;
};

type TypeInfo = { kind: AttachmentKind; extensions: string[]; aliases: string[] };

const TYPES: Record<AttachmentMime, TypeInfo> = {
  "application/pdf": { kind: "pdf", extensions: ["pdf"], aliases: ["application/x-pdf"] },
  "image/png": { kind: "image", extensions: ["png"], aliases: [] },
  "image/jpeg": { kind: "image", extensions: ["jpg", "jpeg", "jpe", "jfif"], aliases: ["image/jpg", "image/pjpeg"] },
  "image/webp": { kind: "image", extensions: ["webp"], aliases: [] },
  "image/gif": { kind: "image", extensions: ["gif"], aliases: [] },
  "image/heic": { kind: "image", extensions: ["heic", "heif"], aliases: ["image/heic-sequence", "image/heif", "image/heif-sequence"] },
  "image/heif": { kind: "image", extensions: ["heif", "heic"], aliases: ["image/heif-sequence", "image/heic", "image/heic-sequence"] },
};

const HEIC_BRANDS = new Set(["heic", "heix", "heim", "heis", "hevc", "hevx", "hevm", "hevs"]);
const HEIF_BRANDS = new Set(["mif1", "msf1", "heif"]);
const GENERIC_DECLARED = new Set(["", "application/octet-stream", "binary/octet-stream"]);

function ascii(bytes: Uint8Array, start: number, length: number): string {
  if (bytes.length < start + length) return "";
  let out = "";
  for (let i = start; i < start + length; i++) out += String.fromCharCode(bytes[i]);
  return out;
}

function startsWith(bytes: Uint8Array, signature: number[], offset = 0): boolean {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((b, i) => bytes[offset + i] === b);
}

function sniffHeif(bytes: Uint8Array): AttachmentMime | null {
  if (ascii(bytes, 4, 4) !== "ftyp") return null;
  const boxSize = ((bytes[0] << 24) >>> 0) + (bytes[1] << 16) + (bytes[2] << 8) + bytes[3];
  if (boxSize < 16) return null;
  const end = Math.min(boxSize, bytes.length);
  const brands = [ascii(bytes, 8, 4)];
  for (let offset = 16; offset + 4 <= end; offset += 4) brands.push(ascii(bytes, offset, 4));
  if (brands.some((brand) => HEIC_BRANDS.has(brand))) return "image/heic";
  if (brands.includes("avif") || brands.includes("avis")) return null;
  if (HEIF_BRANDS.has(brands[0])) return "image/heif";
  return null;
}

export function sniffBytes(bytes: Uint8Array): SniffResult | null {
  let mime: AttachmentMime | null = null;
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) mime = "application/pdf";
  else if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) mime = "image/png";
  else if (startsWith(bytes, [0xff, 0xd8, 0xff])) mime = "image/jpeg";
  else if (ascii(bytes, 0, 6) === "GIF87a" || ascii(bytes, 0, 6) === "GIF89a") mime = "image/gif";
  else if (
    ascii(bytes, 0, 4) === "RIFF" &&
    ascii(bytes, 8, 4) === "WEBP" &&
    ["VP8 ", "VP8L", "VP8X"].includes(ascii(bytes, 12, 4))
  ) {
    mime = "image/webp";
  } else mime = sniffHeif(bytes);
  if (!mime) return null;
  const info = TYPES[mime];
  return { mime, kind: info.kind, extension: info.extensions[0] };
}

function extensionOf(name: string): string | null {
  const base = name.split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || dot === base.length - 1) return null;
  return base.slice(dot + 1).toLowerCase();
}

export function declaredTypeMatches(detected: AttachmentMime, declaredMime: string, fileName: string): boolean {
  const info = TYPES[detected];
  const declared = declaredMime.trim().toLowerCase().split(";")[0].trim();
  if (!GENERIC_DECLARED.has(declared) && declared !== detected && !info.aliases.includes(declared)) return false;
  const extension = extensionOf(fileName);
  if (extension !== null && !info.extensions.includes(extension)) return false;
  return true;
}

export function validateSize(size: number): void {
  if (!Number.isFinite(size) || size <= 0) throw new FileValidationError("empty");
  if (size > MAX_ATTACHMENT_BYTES) throw new FileValidationError("too_large");
}

export type ValidatedFile = SniffResult & { size: number; name: string };

export async function validateAttachmentFile(file: Blob & { name?: string }): Promise<ValidatedFile> {
  validateSize(file.size);
  let head: Uint8Array;
  try {
    head = new Uint8Array(await file.slice(0, SNIFF_BYTES).arrayBuffer());
  } catch {
    throw new FileValidationError("unreadable");
  }
  const detected = sniffBytes(head);
  if (!detected) throw new FileValidationError("unsupported_type");
  const name = typeof file.name === "string" ? file.name : "";
  if (!declaredTypeMatches(detected.mime, file.type ?? "", name)) throw new FileValidationError("type_mismatch");
  return { ...detected, size: file.size, name: safeFileName(name, detected.extension) };
}

export function safeFileName(name: string, extension: string): string {
  const base = (name.split(/[\\/]/).pop() ?? "")
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f-\u009f‪-‮⁦-⁩]/g, "")
    .trim()
    .slice(0, 200);
  return base.length > 0 ? base : `file.${extension}`;
}

export function isBrowserPreviewable(mime: AttachmentMime): boolean {
  return mime !== "image/heic" && mime !== "image/heif";
}
