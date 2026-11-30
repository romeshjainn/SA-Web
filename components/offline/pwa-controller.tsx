"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { allNavItems } from "@/lib/nav";
import {
  applyUpdate,
  disableOfflineShell,
  isServiceWorkerSupported,
  registerServiceWorker,
  warmAppShell,
  watchForUpdates,
} from "@/lib/pwa/register";
import { getOfflineEnabled, subscribeOfflineEnabled } from "@/lib/sync/offline-flag";

const UPDATE_TOAST_ID = "vault-app-update";
const WARMED_KEY = "vault:pwa-warmed";
const DEFAULT_WARM_URLS = allNavItems.map((item) => item.href);

type PwaControllerProps = {
  warmUrls?: readonly string[];
  enabledInDevelopment?: boolean;
};

function markWarmed(): boolean {
  try {
    if (window.sessionStorage.getItem(WARMED_KEY) === "1") return false;
    window.sessionStorage.setItem(WARMED_KEY, "1");
  } catch {
    return true;
  }
  return true;
}

function showUpdateToast(worker: ServiceWorker) {
  toast("Update available", {
    id: UPDATE_TOAST_ID,
    description: "Reload to use the latest version. You'll unlock your vault again.",
    duration: Number.POSITIVE_INFINITY,
    action: { label: "Reload", onClick: () => applyUpdate(worker) },
  });
}

export function PwaController({ warmUrls = DEFAULT_WARM_URLS, enabledInDevelopment = false }: PwaControllerProps) {
  useEffect(() => {
    if (!isServiceWorkerSupported()) return;
    const allowed = enabledInDevelopment || process.env.NODE_ENV === "production";
    let disposed = false;
    let stopWatching: (() => void) | null = null;
    let queue: Promise<void> = Promise.resolve();

    const apply = (enabled: boolean) => {
      queue = queue.then(async () => {
        if (disposed) return;
        stopWatching?.();
        stopWatching = null;
        if (!enabled) {
          toast.dismiss(UPDATE_TOAST_ID);
          await disableOfflineShell();
          return;
        }
        if (!allowed) return;
        const registration = await registerServiceWorker();
        if (!registration || disposed) return;
        stopWatching = watchForUpdates(registration, showUpdateToast);
        await navigator.serviceWorker.ready;
        if (!disposed && markWarmed()) warmAppShell(registration, warmUrls);
      });
    };

    apply(getOfflineEnabled());
    const unsubscribe = subscribeOfflineEnabled(apply);
    return () => {
      disposed = true;
      unsubscribe();
      stopWatching?.();
    };
  }, [warmUrls, enabledInDevelopment]);

  return null;
}
