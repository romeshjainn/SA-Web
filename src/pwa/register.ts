export const SERVICE_WORKER_URL = "/sw.js";

/** Message the page posts to a waiting worker once the user accepts an update (see public/sw.js). */
export const SKIP_WAITING_MESSAGE = { type: "SKIP_WAITING" } as const;

/**
 * The worker is registered in production builds only, so `next dev` never serves stale assets.
 * Set NEXT_PUBLIC_PV_SW_DEV=1 to opt in during development.
 */
export function isServiceWorkerEnabled(): boolean {
  return process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_PV_SW_DEV === "1";
}

let registration: Promise<ServiceWorkerRegistration | null> | null = null;

/**
 * Registers /sw.js (scope "/", `updateViaCache: 'none'` so the browser always revalidates the
 * worker script). Idempotent: every caller shares one registration promise. Resolves to null when
 * service workers are unsupported, disabled, or registration fails.
 */
export function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !isServiceWorkerEnabled()) {
    return Promise.resolve(null);
  }
  registration ??= navigator.serviceWorker
    .register(SERVICE_WORKER_URL, { scope: "/", updateViaCache: "none" })
    .catch(() => null);
  return registration;
}

/** Test-only: forget the shared registration promise. */
export function resetServiceWorkerRegistrationForTests(): void {
  registration = null;
}
