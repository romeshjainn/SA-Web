"use client";

import { useCallback, useEffect, useState } from "react";
import { registerServiceWorker, SKIP_WAITING_MESSAGE } from "./register";

export interface ServiceWorkerUpdate {
  /** A new worker is installed and waiting; the page is still controlled by the old one. */
  updateAvailable: boolean;
  /** Activates the waiting worker and reloads once it takes control. No-op without an update. */
  applyUpdate: () => void;
}

/**
 * Registers the service worker and reports when an update is waiting. The first install (no
 * controller yet) is not an "update" and is never announced.
 */
export function useServiceWorkerUpdate(): ServiceWorkerUpdate {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    let disposed = false;
    let detach = () => {};

    void registerServiceWorker().then((reg) => {
      if (!reg || disposed) return;
      const controlled = () => navigator.serviceWorker.controller !== null;

      if (reg.waiting && controlled()) setWaiting(reg.waiting);

      const onUpdateFound = () => {
        const installing = reg.installing;
        if (!installing) return;
        const onStateChange = () => {
          if (installing.state === "installed" && controlled() && !disposed) {
            setWaiting(reg.waiting ?? installing);
          }
        };
        installing.addEventListener("statechange", onStateChange);
      };
      reg.addEventListener("updatefound", onUpdateFound);
      detach = () => reg.removeEventListener("updatefound", onUpdateFound);
    });

    return () => {
      disposed = true;
      detach();
    };
  }, []);

  const applyUpdate = useCallback(() => {
    if (!waiting) return;
    let reloading = false;
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => {
        if (reloading) return;
        reloading = true;
        window.location.reload();
      },
      { once: true },
    );
    waiting.postMessage(SKIP_WAITING_MESSAGE);
  }, [waiting]);

  return { updateAvailable: waiting !== null, applyUpdate };
}
