"use client";

import { useState } from "react";
import { useServiceWorkerUpdate } from "./use-service-worker-update";

const BUTTON_BASE =
  "inline-flex min-h-touch items-center justify-center rounded-md px-4 text-sm font-medium transition-colors duration-[var(--pv-dur-fast)] ease-pv";

/**
 * Mount once in the app shell. Registers the service worker (production, or dev with
 * NEXT_PUBLIC_PV_SW_DEV=1) and, when a new version is waiting, shows a calm banner. The update
 * is applied only when the user chooses "Update" (the worker never skips waiting on its own).
 */
export function PwaClient() {
  const { updateAvailable, applyUpdate } = useServiceWorkerUpdate();
  const [deferred, setDeferred] = useState(false);

  const visible = updateAvailable && !deferred;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[var(--pv-bottom-offset,0px)] z-50 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      {visible ? (
        <div className="pointer-events-auto flex w-full max-w-md flex-wrap items-center gap-3 rounded-lg border border-border bg-raised p-3 pl-4 text-text shadow-2">
          <p className="min-w-0 flex-1 text-sm">A new version of Personal Vault is ready.</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDeferred(true)}
              className={`${BUTTON_BASE} text-muted hover:bg-sunken hover:text-text`}
            >
              Later
            </button>
            <button
              type="button"
              onClick={applyUpdate}
              className={`${BUTTON_BASE} bg-accent text-accent-contrast hover:bg-accent-hover`}
            >
              Update
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
