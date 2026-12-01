"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { confirmExit, DASHBOARD_PATH, EXIT_INTERVAL_MS, handleBack } from "@/lib/native/back-navigation";
import { isNativeAndroid } from "@/lib/sms/native";

const TOAST_ID = "android-back-exit";

export function AndroidBackHandler() {
  const router = useRouter();

  useEffect(() => {
    if (!isNativeAndroid()) return;
    let disposed = false;
    let remove: (() => Promise<void>) | undefined;

    const listen = async () => {
      const [{ Capacitor }, { App }] = await Promise.all([import("@capacitor/core"), import("@capacitor/app")]);
      if (disposed || !Capacitor.isPluginAvailable("App")) return;
      const listener = await App.addListener("backButton", () =>
        handleBack({
          navigateHome: () => router.replace(DASHBOARD_PATH),
          requestExit: () => {
            if (confirmExit()) void App.exitApp();
            else toast("Press back again to exit", { id: TOAST_ID, duration: EXIT_INTERVAL_MS });
          },
        })
      );
      if (disposed) void listener.remove();
      else remove = listener.remove;
    };

    void listen().catch(() => undefined);
    return () => {
      disposed = true;
      void remove?.();
    };
  }, [router]);

  return null;
}
