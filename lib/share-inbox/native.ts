import { isNativeAndroid } from "@/lib/sms/native";
import type { SharedLink } from "@/lib/share-inbox/import";

type ShareInboxPlugin = {
  list(): Promise<{ items: (SharedLink & { id: string; at: number })[] }>;
  remove(options: { ids: string[] }): Promise<void>;
  clear(): Promise<void>;
};

let plugin: Promise<{ inbox: ShareInboxPlugin }> | null = null;

function loadShareInbox() {
  if (!plugin) {
    plugin = import("@capacitor/core").then(({ registerPlugin }) => ({ inbox: registerPlugin<ShareInboxPlugin>("ShareInbox") }));
    plugin.catch(() => {
      plugin = null;
    });
  }
  return plugin;
}

export async function listShareInbox() {
  const { inbox } = await loadShareInbox();
  return (await inbox.list()).items;
}

export async function removeFromShareInbox(ids: string[]) {
  const { inbox } = await loadShareInbox();
  await inbox.remove({ ids });
}

export async function clearShareInbox() {
  if (!isNativeAndroid()) return;
  const { inbox } = await loadShareInbox();
  await inbox.clear();
}
