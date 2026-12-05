/** Synchronisation contract (spec §5, Phase 04). */
export type SyncStatus = "online" | "offline" | "pending" | "failed" | "conflict" | "partial";

export type MutationKind = "create" | "update" | "delete" | "archive" | "restore";

export interface QueuedMutation {
  /** Client-generated idempotency id. */
  id: string;
  recordId: string;
  recordType: string;
  kind: MutationKind;
  /** Version the client based this change on (optimistic concurrency). */
  baseVersion: number;
  enqueuedAt: string;
  attempts: number;
}

export interface SyncState {
  status: SyncStatus;
  pending: number;
  conflicts: number;
  lastSyncedAt?: string;
  lastError?: string;
}

export interface SyncEngine {
  getState(): SyncState;
  syncNow(): Promise<SyncState>;
  subscribe(listener: (state: SyncState) => void): () => void;
}
