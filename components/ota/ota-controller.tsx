"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { OTA_SHELL_URLS } from "@/lib/ota/shell-urls";
import { markNotified } from "@/lib/ota/record";
import {
  cancelBoot,
  checkForUpdate,
  CONFIRM_AFTER_MS,
  confirmBoot,
  getUpdateSnapshot,
  hasBootFailed,
  restartToUpdate,
  subscribeUpdates,
} from "@/lib/ota/updater";
import { isServiceWorkerSupported } from "@/lib/pwa/register";
import { isNativeAndroid } from "@/lib/sms/native";

const TOAST_ID = "vault-ota";

function notifyWhenReady() {
  const { status, latest } = getUpdateSnapshot();
  if (status !== "ready" || !latest || !markNotified(latest.id)) return;
  toast("Update ready", {
    id: TOAST_ID,
    description: "It installs the next time you open Vault.",
    action: { label: "Restart", onClick: () => void restartToUpdate() },
  });
}

type OtaControllerProps = {
  signedIn?: boolean;
};

export function OtaController({ signedIn = true }: OtaControllerProps) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !isNativeAndroid() || !isServiceWorkerSupported()) return;
    const urls = signedIn ? OTA_SHELL_URLS : [];
    let disposed = false;
    let confirmed = false;

    const timer = setTimeout(async () => {
      if (hasBootFailed()) return;
      confirmed = true;
      await navigator.serviceWorker.ready;
      await confirmBoot(urls);
      if (!disposed && signedIn) await checkForUpdate(urls);
    }, CONFIRM_AFTER_MS);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (!confirmed && !hasBootFailed()) cancelBoot();
      } else if (confirmed && signedIn) {
        void checkForUpdate(urls);
      }
    };
    const onOnline = () => {
      if (confirmed && signedIn) void checkForUpdate(urls);
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    const unsubscribe = signedIn ? subscribeUpdates(notifyWhenReady) : undefined;
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
      unsubscribe?.();
    };
  }, [signedIn]);

  return null;
}
