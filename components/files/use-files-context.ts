"use client";

import { useMemo, useState } from "react";
import type { FilesSupabaseClient } from "@/lib/files/attachments";
import { attachmentCacheFromSyncEngine } from "@/lib/files/cache";
import type { AttachmentBlobCache } from "@/lib/files/types";
import { useOptionalSyncEngine } from "@/lib/vault-store";
import { createClient } from "@/lib/supabase/client";
import { useVaultSession } from "@/lib/vault/session-provider";

export type FilesContext = {
  userId: string | null;
  vaultKey: CryptoKey | null;
  supabase: FilesSupabaseClient;
  cache?: AttachmentBlobCache | null;
};

let browserClient: FilesSupabaseClient | null = null;

function getBrowserClient(): FilesSupabaseClient {
  browserClient ??= createClient();
  return browserClient;
}

export function useFilesContext(): FilesContext {
  const session = useVaultSession();
  const [supabase] = useState(getBrowserClient);
  const engine = useOptionalSyncEngine();
  const cache = useMemo(() => (engine ? attachmentCacheFromSyncEngine(engine) : null), [engine]);
  let vaultKey: CryptoKey | null = null;
  if (session.status === "unlocked") {
    try {
      vaultKey = session.getVaultKey();
    } catch {
      vaultKey = null;
    }
  }
  return { userId: session.userId, vaultKey, supabase, cache };
}
