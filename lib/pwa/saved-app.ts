import { OTA_STATE_CACHE, SHELL_CACHE, shellCacheKey } from "@/lib/pwa/sw-rules";

export async function isAppSaved(native: boolean): Promise<boolean> {
  try {
    const home = shellCacheKey(window.location.origin + "/");
    if (!(await caches.has(SHELL_CACHE))) return false;
    if (!native) return (await (await caches.open(SHELL_CACHE)).match(home)) !== undefined;
    if (!(await caches.has(OTA_STATE_CACHE))) return false;
    const stored = await (await caches.open(OTA_STATE_CACHE)).match(window.location.origin + "/__ota/state");
    const state = stored ? ((await stored.json()) as { confirmed?: unknown } | null) : null;
    return Boolean(state?.confirmed);
  } catch {
    return false;
  }
}
