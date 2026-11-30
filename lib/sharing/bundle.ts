import { z } from "zod";
import { decryptBytes, decryptJson, encryptBytes, encryptJson } from "@/lib/crypto/aead";
import { VaultCryptoError } from "@/lib/crypto/errors";
import { randomId } from "@/lib/crypto/random";
import type { Envelope } from "@/lib/crypto/types";
import { getDocumentType } from "@/lib/document-types";
import type { DocumentFile, VaultDocument } from "@/lib/types";
import {
  SHARE_FILE_MIME_TYPES,
  SHARE_MAX_BUNDLE_BYTES,
  SHARE_MAX_DOCUMENTS,
  SHARE_MAX_FILE_BYTES,
  SHARE_MAX_FILES,
  type ShareFileMime,
} from "./constants";

export const SHARE_BUNDLE_AAD = "vault:v1:share:bundle";

export function shareFileAad(fileId: string) {
  return `vault:v1:share:file:${fileId}`;
}

const text = (max: number) => z.string().max(max);

const sharedFileSchema = z.object({
  id: z.uuid(),
  name: text(255).min(1),
  kind: z.enum(["pdf", "image"]),
  mime: z.enum(SHARE_FILE_MIME_TYPES),
  size: z.number().int().positive().max(SHARE_MAX_FILE_BYTES),
  pages: z.number().int().positive().max(100_000).optional(),
});

const sharedDetailSchema = z.object({
  label: text(120).min(1),
  value: text(4000),
  mono: z.boolean().optional(),
  date: z.boolean().optional(),
});

const sharedDocumentSchema = z.object({
  id: z.uuid(),
  type: text(64).min(1),
  typeLabel: text(120).min(1),
  title: text(300),
  holder: text(300),
  number: text(200).optional(),
  numberLabel: text(120),
  issuer: text(300).optional(),
  issuerLabel: text(120),
  issuedOn: text(40).optional(),
  expiresOn: text(40).optional(),
  details: z.array(sharedDetailSchema).max(100),
  customFields: z.array(z.object({ label: text(120).min(1), value: text(4000) })).max(100),
  files: z.array(sharedFileSchema).max(SHARE_MAX_FILES),
});

export const shareBundleSchema = z.object({
  format: z.literal("vault-share"),
  version: z.literal(1),
  createdAt: z.iso.datetime({ offset: true }),
  documents: z.array(sharedDocumentSchema).min(1).max(SHARE_MAX_DOCUMENTS),
});

export type SharedFile = z.infer<typeof sharedFileSchema>;
export type SharedDetail = z.infer<typeof sharedDetailSchema>;
export type SharedDocument = z.infer<typeof sharedDocumentSchema>;
export type ShareBundle = z.infer<typeof shareBundleSchema>;

export type ShareBundleErrorCode =
  | "no_documents"
  | "too_many_documents"
  | "too_many_files"
  | "file_too_large"
  | "unsupported_file"
  | "bundle_too_large"
  | "invalid_bundle";

const BUNDLE_ERROR_MESSAGES: Record<ShareBundleErrorCode, string> = {
  no_documents: "Select at least one document to share.",
  too_many_documents: `A link can include up to ${SHARE_MAX_DOCUMENTS} documents.`,
  too_many_files: `A link can include up to ${SHARE_MAX_FILES} files.`,
  file_too_large: "One of the files is larger than 25 MB.",
  unsupported_file: "One of the files isn't a PDF or supported image.",
  bundle_too_large: "These documents are too large to share in one link.",
  invalid_bundle: "The shared content couldn't be read.",
};

export class ShareBundleError extends Error {
  readonly code: ShareBundleErrorCode;
  constructor(code: ShareBundleErrorCode) {
    super(BUNDLE_ERROR_MESSAGES[code]);
    this.name = "ShareBundleError";
    this.code = code;
  }
}

function startsWith(bytes: Uint8Array, signature: number[], offset = 0) {
  if (bytes.length < offset + signature.length) return false;
  return signature.every((value, index) => bytes[offset + index] === value);
}

function ascii(value: string) {
  return Array.from(value, (char) => char.charCodeAt(0));
}

const HEIC_BRANDS = ["heic", "heix", "hevc", "hevx", "heim", "heis", "mif1", "msf1"];

export function sniffShareMime(bytes: Uint8Array): ShareFileMime | null {
  if (startsWith(bytes, ascii("%PDF-"))) return "application/pdf";
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, ascii("RIFF")) && startsWith(bytes, ascii("WEBP"), 8)) return "image/webp";
  if (startsWith(bytes, ascii("GIF87a")) || startsWith(bytes, ascii("GIF89a"))) return "image/gif";
  if (startsWith(bytes, ascii("ftyp"), 4) && bytes.length >= 12) {
    const brand = String.fromCharCode(...bytes.subarray(8, 12));
    if (HEIC_BRANDS.includes(brand)) return "image/heic";
  }
  return null;
}

const UNSAFE_FILE_CHARS = /[\u0000-\u001f\u007f<>:"/\\|?*]/g;

export function sanitizeFileName(name: string, fallback = "file") {
  const cleaned = name.normalize("NFC").replace(UNSAFE_FILE_CHARS, "").replace(/^\.+/, "").trim().slice(0, 255);
  return cleaned || fallback;
}

function optionalText(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export type ShareAttachmentFetcher = (document: VaultDocument, file: DocumentFile) => Promise<Uint8Array>;

export type ShareObject = { id: string; data: Uint8Array };

export type CreateShareBundleInput = {
  documents: VaultDocument[];
  key: CryptoKey;
  fetchAttachment: ShareAttachmentFetcher;
  includeFiles?: boolean;
  fileIds?: readonly string[];
  now?: Date;
  onFileEncrypted?: (done: number, total: number) => void;
};

export type CreatedShareBundle = {
  bundle: Envelope;
  objects: ShareObject[];
};

export async function createShareBundle({
  documents,
  key,
  fetchAttachment,
  includeFiles = true,
  fileIds,
  now = new Date(),
  onFileEncrypted,
}: CreateShareBundleInput): Promise<CreatedShareBundle> {
  if (documents.length === 0) throw new ShareBundleError("no_documents");
  if (documents.length > SHARE_MAX_DOCUMENTS) throw new ShareBundleError("too_many_documents");
  const selected = fileIds ? new Set(fileIds) : null;
  const filesOf = (doc: VaultDocument) => (includeFiles ? doc.files.filter((file) => !selected || selected.has(file.id)) : []);
  const totalFiles = documents.reduce((sum, doc) => sum + filesOf(doc).length, 0);
  if (totalFiles > SHARE_MAX_FILES) throw new ShareBundleError("too_many_files");

  const objects: ShareObject[] = [];
  const shared: SharedDocument[] = [];

  for (const doc of documents) {
    const config = getDocumentType(doc.type);
    const files: SharedFile[] = [];

    for (const file of filesOf(doc)) {
      const bytes = await fetchAttachment(doc, file);
      if (bytes.length === 0 || bytes.length > SHARE_MAX_FILE_BYTES) throw new ShareBundleError("file_too_large");
      const mime = sniffShareMime(bytes);
      if (!mime) throw new ShareBundleError("unsupported_file");
      const id = randomId();
      objects.push({ id, data: await encryptBytes(key, bytes, shareFileAad(id)) });
      files.push({
        id,
        name: sanitizeFileName(file.name),
        kind: mime === "application/pdf" ? "pdf" : "image",
        mime,
        size: bytes.length,
        ...(file.pages && Number.isInteger(file.pages) && file.pages > 0 ? { pages: file.pages } : {}),
      });
      onFileEncrypted?.(objects.length, totalFiles);
    }

    shared.push({
      id: randomId(),
      type: doc.type,
      typeLabel: (doc.type === "custom" ? doc.customTypeLabel?.trim().slice(0, 120) : undefined) || config.label,
      title: doc.title,
      holder: doc.holder,
      number: optionalText(doc.number),
      numberLabel: config.numberLabel,
      issuer: optionalText(doc.issuer),
      issuerLabel: config.issuerLabel,
      issuedOn: optionalText(doc.issuedOn),
      expiresOn: optionalText(doc.expiresOn),
      details: config.fields
        .map((field) => ({
          label: field.label,
          value: doc.values[field.key]?.trim() ?? "",
          ...(field.mono ? { mono: true } : {}),
          ...(field.type === "date" ? { date: true } : {}),
        }))
        .filter((detail) => detail.value !== ""),
      customFields: doc.customFields
        .map((field) => ({ label: field.label.trim(), value: field.value.trim() }))
        .filter((field) => field.label !== "" && field.value !== ""),
      files,
    });
  }

  const parsed = shareBundleSchema.safeParse({
    format: "vault-share",
    version: 1,
    createdAt: now.toISOString(),
    documents: shared,
  } satisfies ShareBundle);
  if (!parsed.success) throw new ShareBundleError("invalid_bundle");

  const bundle = await encryptJson(key, parsed.data, SHARE_BUNDLE_AAD);
  if (bundle.ct.length + bundle.iv.length > SHARE_MAX_BUNDLE_BYTES) throw new ShareBundleError("bundle_too_large");
  return { bundle, objects };
}

export async function decryptShareBundle(key: CryptoKey, envelope: Envelope): Promise<ShareBundle> {
  const value = await decryptJson<unknown>(key, envelope, SHARE_BUNDLE_AAD);
  const parsed = shareBundleSchema.safeParse(value);
  if (!parsed.success) throw new VaultCryptoError("decrypt_failed");
  return parsed.data;
}

export async function decryptShareFile(key: CryptoKey, fileId: string, data: Uint8Array) {
  return decryptBytes(key, data, shareFileAad(fileId));
}
