"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { isAppSaved } from "@/lib/pwa/saved-app";
import { useOnlineStatus } from "@/lib/pwa/use-online-status";
import { downloadAttachmentCiphertext } from "@/lib/files/attachments";
import { isNativeAndroid } from "@/lib/sms/native";
import { createClient } from "@/lib/supabase/client";
import { resetOfflineCopy, setOfflineCopy } from "@/lib/sync/offline-copy";
import { checkSpace, downloadOfflineFiles, summarizeOfflineFiles } from "@/lib/sync/offline-files";
import { getOfflineEnabled, subscribeOfflineEnabled } from "@/lib/sync/offline-flag";
import { estimateStorage } from "@/lib/sync/storage";
import { createIdbKeyringCache } from "@/lib/vault/keyring-cache";
import { useVaultSession } from "@/lib/vault/session-provider";
import { fetchAttachmentRows } from "@/components/settings/backup-service";
import { useSyncEngine, useSyncStatus } from "@/components/settings/use-sync-engine";

const APP_CHECK_MS = 5_000;

export function OfflineCopySync() {
  const { userId } = useVaultSession();
  const engine = useSyncEngine();
  const status = useSyncStatus();
  const online = useOnlineStatus();
  const enabled = useSyncExternalStore(subscribeOfflineEnabled, getOfflineEnabled, () => false);
  const ready = enabled && status?.offlineReady === true;
  const lastSyncAt = status?.lastSyncAt;
  const running = useRef(false);

  useEffect(() => {
    if (!enabled || !userId) {
      resetOfflineCopy();
      return;
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = true;
    const check = async () => {
      const keySaved = await createIdbKeyringCache()
        ?.get(userId)
        .catch(() => null);
      const appSaved = Boolean(keySaved) && (await isAppSaved(isNativeAndroid()));
      if (!active) return;
      setOfflineCopy({ appSaved });
      if (!appSaved) timer = setTimeout(() => void check(), APP_CHECK_MS);
    };
    void check();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [enabled, userId]);

  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!enabled) abort.current?.abort();
  }, [enabled]);
  useEffect(() => () => abort.current?.abort(), [engine]);

  useEffect(() => {
    if (!ready || !online || !engine || !userId || running.current) return;
    const controller = new AbortController();
    abort.current = controller;
    running.current = true;
    const save = async () => {
      const supabase = createClient();
      const rows = await fetchAttachmentRows(supabase);
      const files = rows.filter((row) => !row.deleted).map((row) => ({ id: row.id, sha256: row.sha256, sizeBytes: row.size_bytes }));
      const cachedIds = await engine.cachedAttachmentIds();
      const missing = files.filter((file) => !cachedIds.has(file.id));
      if (!missing.length) return true;
      const summary = summarizeOfflineFiles(files, cachedIds);
      if (!checkSpace(summary.totalBytes - summary.cachedBytes, await estimateStorage()).ok) return false;
      const result = await downloadOfflineFiles({
        files: missing,
        engine: {
          cacheAttachment: engine.cacheAttachment,
          getCachedAttachment: engine.getCachedAttachment,
          removeCachedAttachment: engine.removeCachedAttachment,
          cachedAttachmentIds: async () => new Set<string>(),
        },
        signal: controller.signal,
        fetchCiphertext: (file, signal) => downloadAttachmentCiphertext({ attachment: file, userId, supabase, cache: null, signal }),
      });
      return !result.aborted && result.failures.length === 0;
    };
    void save()
      .then(
        (filesSaved) => !controller.signal.aborted && setOfflineCopy({ filesSaved, filesFailed: !filesSaved }),
        () => !controller.signal.aborted && setOfflineCopy({ filesFailed: true }),
      )
      .finally(() => {
        running.current = false;
      });
  }, [ready, online, engine, userId, lastSyncAt]);

  return null;
}
