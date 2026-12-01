import { disableOfflineShell } from "@/lib/pwa/register";
import { clearShareInbox } from "@/lib/share-inbox/native";
import { clearSmsState } from "@/lib/sms/state-store";
import type { SyncEngine } from "@/lib/sync/engine";
import { localDbName } from "@/lib/sync/local-db";
import { setOfflineEnabled } from "@/lib/sync/offline-flag";
import { cancelAllNotifications } from "@/lib/reminders/native";
import { clearDeviceKey } from "@/lib/vault/device-key-store";
import { clearCachedKeyring } from "@/lib/vault/keyring-cache";
import { DEVICE_ID_KEY_PREFIX } from "@/components/account/device-registry";

function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve();
    try {
      const request = indexedDB.deleteDatabase(name);
      request.onsuccess = () => resolve();
      request.onerror = () => resolve();
      request.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function wipeDeviceData({ userId, engine }: { userId: string; engine: SyncEngine | null }): Promise<void> {
  await clearDeviceKey(userId).catch(() => undefined);
  await cancelAllNotifications().catch(() => undefined);
  await clearSmsState(userId).catch(() => undefined);
  await clearShareInbox().catch(() => undefined);
  if (engine) {
    await engine.clearLocal({ force: true }).catch(() => undefined);
    await engine.stop().catch(() => undefined);
  }
  try {
    await deleteDatabase(localDbName(userId));
  } catch {}
  await clearCachedKeyring(userId).catch(() => undefined);
  setOfflineEnabled(false);
  await disableOfflineShell().catch(() => undefined);
  try {
    localStorage.removeItem(`${DEVICE_ID_KEY_PREFIX}${userId}`);
  } catch {}
}
