import type { Envelope } from "@/lib/crypto/types";
import type { AttachmentKind, AttachmentMime } from "./sniff";

export type AttachmentRef = {
  id: string;
  name: string;
  mime: AttachmentMime;
  kind: AttachmentKind;
  sizeBytes: number;
  sha256: string;
  wrappedKey: Envelope;
  itemId: string | null;
};

export type TransferPhase = "validating" | "encrypting" | "uploading" | "saving" | "downloading" | "verifying" | "decrypting";

export type TransferProgress = {
  phase: TransferPhase;
  loaded: number;
  total: number;
};

export type ProgressHandler = (progress: TransferProgress) => void;

export type AttachmentBlobCache = {
  get(attachmentId: string): Promise<Uint8Array | null | undefined>;
  put(attachmentId: string, ciphertext: Uint8Array): Promise<void>;
  delete(attachmentId: string): Promise<void>;
};

export type DecryptedAttachment = {
  bytes: Uint8Array<ArrayBuffer>;
  mime: AttachmentMime;
  kind: AttachmentKind;
};
