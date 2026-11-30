"use client";

import type { SyncEngine } from "@/lib/sync/engine";
import type { SyncStatus } from "@/lib/sync/types";
import { useVaultSync } from "@/lib/vault-store";

export function useSyncEngine(): SyncEngine | null {
  return useVaultSync().engine;
}

export function useSyncStatus(): SyncStatus | null {
  const sync = useVaultSync();
  return sync.engine ? sync.status : null;
}
