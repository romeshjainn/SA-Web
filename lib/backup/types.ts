import type { Envelope } from "@/lib/crypto/types";
import type { Tables, VaultCollection } from "@/lib/supabase/database.types";
import type { BackupSummary } from "./format";

export type BackupSourceKeyring = Pick<Tables<"vault_keyring">, "kdf" | "wrapped_key">;
export type BackupSourceItem = Pick<
  Tables<"vault_items">,
  "id" | "collection" | "envelope" | "deleted" | "client_updated_at"
>;
export type BackupSourceAttachment = Pick<
  Tables<"attachments">,
  "id" | "item_id" | "size_bytes" | "sha256" | "wrapped_key" | "deleted"
>;

export type BackupFailureReason =
  | "invalid_entry"
  | "decrypt_failed"
  | "fetch_failed"
  | "integrity_failed"
  | "quota_exceeded"
  | "write_failed";

export type BackupEntryFailure = {
  kind: "item" | "attachment";
  id: string;
  reason: BackupFailureReason;
};

export type BackupPhase = "verifying" | "items" | "attachments" | "finalizing" | "done";

export type BackupProgress = {
  phase: BackupPhase;
  done: number;
  total: number;
};

export type CreateBackupOptions = {
  userId: string;
  vaultKey: CryptoKey;
  keyring: BackupSourceKeyring;
  rows: readonly BackupSourceItem[];
  attachments?: readonly BackupSourceAttachment[];
  fetchAttachment?: (id: string) => Promise<Uint8Array>;
  onProgress?: (progress: BackupProgress) => void;
  now?: Date;
};

export type CreateBackupResult = {
  text: string;
  filename: string;
  summary: BackupSummary;
  failures: BackupEntryFailure[];
};

export type RestoreMode = "skip-existing" | "overwrite";

export type RestoredItem = {
  id: string;
  collection: VaultCollection;
  envelope: Envelope;
  clientUpdatedAt: string | null;
  exists: boolean;
};

export type RestoredAttachment = {
  id: string;
  itemId: string | null;
  sizeBytes: number;
  sha256: string;
  wrappedKey: Envelope;
  ciphertext: Uint8Array<ArrayBuffer>;
  exists: boolean;
  rekeyed: boolean;
};

export type RestoreWriter = {
  writeItem: (item: RestoredItem) => Promise<void>;
  writeAttachment: (attachment: RestoredAttachment) => Promise<void>;
};

export type RestoreBackupOptions = {
  text: string;
  password: string;
  userId: string;
  vaultKey: CryptoKey;
  existing?: {
    itemIds?: Iterable<string>;
    attachmentIds?: Iterable<string>;
    deletedAttachmentIds?: Iterable<string>;
  };
  mode?: RestoreMode;
  writer: RestoreWriter;
  onProgress?: (progress: BackupProgress) => void;
};

export type RestoreCounts = {
  restored: number;
  skipped: number;
  failed: number;
};

export type RestoreReport = {
  summary: BackupSummary;
  items: RestoreCounts;
  attachments: RestoreCounts;
  failures: BackupEntryFailure[];
  complete: boolean;
};
