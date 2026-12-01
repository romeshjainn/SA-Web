import { useSyncExternalStore } from "react";

export type InstallOutcome = "accepted" | "dismissed" | "unavailable";
export type InstallState = "unavailable" | "available" | "installed";

type BeforeInstallPromptEvent = Event & {
  prompt(): Promise<unknown>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

const STANDALONE_QUERY =
  "(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui), (display-mode: window-controls-overlay)";

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
let stopCapture: (() => void) | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function standaloneMedia(): MediaQueryList | null {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(STANDALONE_QUERY) : null;
}

export function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  if ((navigator as Navigator & { standalone?: boolean }).standalone === true) return true;
  return standaloneMedia()?.matches ?? false;
}

export function startInstallCapture(): () => void {
  if (typeof window === "undefined") return () => {};
  if (stopCapture) return stopCapture;

  const onPrompt = (event: Event) => {
    event.preventDefault();
    deferred = event as BeforeInstallPromptEvent;
    installed = false;
    emit();
  };
  const onInstalled = () => {
    deferred = null;
    installed = true;
    emit();
  };
  window.addEventListener("beforeinstallprompt", onPrompt);
  window.addEventListener("appinstalled", onInstalled);
  stopCapture = () => {
    window.removeEventListener("beforeinstallprompt", onPrompt);
    window.removeEventListener("appinstalled", onInstalled);
    deferred = null;
    installed = false;
    stopCapture = null;
  };
  return stopCapture;
}

export function getInstallState(): InstallState {
  if (installed || isStandalone()) return "installed";
  return deferred ? "available" : "unavailable";
}

export async function promptInstall(): Promise<InstallOutcome> {
  const event = deferred;
  if (!event) return "unavailable";
  deferred = null;
  try {
    await event.prompt();
    return (await event.userChoice).outcome;
  } catch {
    return "unavailable";
  } finally {
    emit();
  }
}

function subscribe(listener: () => void): () => void {
  const media = standaloneMedia();
  listeners.add(listener);
  media?.addEventListener?.("change", listener);
  return () => {
    listeners.delete(listener);
    media?.removeEventListener?.("change", listener);
  };
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(subscribe, getInstallState, () => "unavailable");
}
