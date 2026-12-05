/**
 * Encrypted record store contract (Phase 04). Shared by the Route Handlers (server) and the client
 * repository. The server only ever sees `ServerRecord` (ciphertext + minimal metadata).
 *
 * Plaintext metadata on the server: id, owner, type, revision, seq, timestamps, deleted (tombstone).
 * Everything else — including favourite/archived/trashed state, tags and titles — is inside the
 * encrypted body (`RecordPlaintext`).
 */
import type { RecordCiphertext } from "@/core/crypto/types";

export interface ServerRecord {
  id: string;
  type: string;
  /** Per-record revision, starts at 1 on create, +1 on every write. Bound into the AAD. */
  revision: number;
  /** Per-user monotonically increasing change sequence (server-assigned). Used for pull cursors. */
  seq: number;
  createdAt: string;
  updatedAt: string;
  /** Hard-deleted (purged) tombstone: ciphertext is null. */
  deleted: boolean;
  ciphertext: RecordCiphertext | null;
}

/** GET /api/records?since=<seq>&limit=<n≤500> */
export interface PullResponse {
  records: ServerRecord[];
  /** Highest seq included; pass back as `since`. */
  cursor: number;
  hasMore: boolean;
}

/**
 * PUT /api/records/[id]  — create (baseRevision 0) or update (baseRevision = current revision).
 * The client encrypts with AAD revision = baseRevision + 1 before sending.
 * 200 → { record: ServerRecord }   409 → { error, current: ServerRecord } (conflict)
 * `deleted: true` with `ciphertext: null` purges (tombstone).
 */
export interface PutRecordRequest {
  type: string;
  baseRevision: number;
  ciphertext: RecordCiphertext | null;
  deleted?: boolean;
}

export interface PutRecordResponse {
  record: ServerRecord;
}

export interface ConflictResponse {
  error: { code: "conflict"; message: string };
  current: ServerRecord;
}

/** Blobs: PUT/GET/DELETE /api/blobs/[id], body = raw ciphertext bytes (application/octet-stream), ≤ 25 MiB. */
export const MAX_BLOB_BYTES = 25 * 1024 * 1024;
export const MAX_RECORD_CIPHERTEXT_BYTES = 1024 * 1024;
export const RECORD_TYPE_RE = /^[a-z][a-z0-9-]{1,47}$/;

/** Decrypted record body (inside the AEAD). `data` is module-specific. */
export interface RecordPlaintext<T = unknown> {
  schema: 1;
  data: T;
  meta: RecordMeta;
}

export interface RecordMeta {
  favorite?: boolean;
  /** ISO timestamps; lifecycle lives in the encrypted body. */
  archivedAt?: string | null;
  trashedAt?: string | null;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

/** Decrypted view-model held in memory only while unlocked. */
export interface VaultRecord<T = unknown> {
  id: string;
  type: string;
  revision: number;
  data: T;
  meta: RecordMeta;
  /** Local sync state for this record. */
  syncState: "synced" | "pending" | "conflict" | "failed";
}
