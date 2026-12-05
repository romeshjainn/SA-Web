/** Non-sensitive UI preference: the user dismissed the install card on this device. */
export const INSTALL_DISMISSED_KEY = "pv-install-dismissed";

const listeners = new Set<() => void>();

export function readInstallDismissed(): boolean {
  try {
    return window.localStorage.getItem(INSTALL_DISMISSED_KEY) === "1";
  } catch {
    return false; // storage blocked (private mode, policy): show the card, never crash
  }
}

export function writeInstallDismissed(): void {
  try {
    window.localStorage.setItem(INSTALL_DISMISSED_KEY, "1");
  } catch {
    // Dismissal still applies for this page view via the in-memory flag below.
  }
  dismissedThisSession = true;
  for (const listener of listeners) listener();
}

let dismissedThisSession = false;

export function getInstallDismissed(): boolean {
  return dismissedThisSession || readInstallDismissed();
}

export function subscribeInstallDismissed(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === INSTALL_DISMISSED_KEY) listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Test-only. */
export function resetInstallDismissedForTests(): void {
  dismissedThisSession = false;
}
