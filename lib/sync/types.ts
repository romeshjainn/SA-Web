import type { Envelope } from "@/lib/crypto/types";
import type { VaultCollection } from "@/lib/supabase/database.types";
import type { SyncErrorCode } from "@/lib/sync/errors";

export type { VaultCollection };

export type RemoteRow = {
  id: string;
  collection: VaultCollection;
  envelope: Envelope | null;
  revision: number;
  deleted: boolean;
  key_version: number;
  client_updated_at: string | null;
  updated_at: string;
  seq: number;
  pending?: boolean;
};

export type LocalChange = {
  id: string;
  collection: VaultCollection;
  envelope: Envelope | null;
  deleted?: boolean;
  clientUpdatedAt?: string;
  touch?: boolean;
  attachmentIds?: string[];
};

export type OutboxEntry = {
  id: string;
  collection: VaultCollection;
  envelope: Envelope | null;
  deleted: boolean;
  clientUpdatedAt: string;
  baseRevision: number;
  order: number;
  version: number;
  failedCode?: SyncErrorCode;
  touch?: boolean;
  attachmentIds?: string[];
};

export type SyncState = "idle" | "syncing" | "offline" | "error";

export type SyncStatus = {
  state: SyncState;
  pending: number;
  failed: number;
  lastSyncAt?: string;
  error?: string;
  errorCode?: SyncErrorCode;
  offlineReady: boolean;
  localReady?: boolean;
};

export type SyncConflict = {
  id: string;
  collection: VaultCollection;
  winner: "local" | "server";
  localClientUpdatedAt: string | null;
  serverClientUpdatedAt: string | null;
  serverRevision: number;
  minor?: boolean;
  preserved?: boolean;
};

export type SecurityResetReason = "session_revoked" | "keyring_changed";

export type OfflineFileFailure = { id: string; reason: "network" | "integrity" | "quota" | "storage" };

export type RemoteChangeBatch = {
  source: "pull" | "conflict" | "repair" | "discard";
  rows: RemoteRow[];
  conflicts: SyncConflict[];
};

export type ClearLocalResult =
  | { cleared: true; discardedChanges: number }
  | { cleared: false; pendingChanges: number; reason: "offline" | "sync-failed" | "failed-changes" };

export type AttachmentCacheRecord = {
  id: string;
  data: Uint8Array;
  sha256: string;
  size: number;
  cachedAt: string;
};

export type CachedKeyring = {
  kdf: {
    alg: "argon2id";
    v: 19;
    memoryKiB: number;
    iterations: number;
    parallelism: number;
    salt: string;
  };
  wrapped_key: Envelope;
  wrapped_key_recovery: Envelope | null;
  key_version: number;
  updated_at: string;
};
