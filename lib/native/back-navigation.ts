import { useEffect, useEffectEvent } from "react";

export const DASHBOARD_PATH = "/";
export const EXIT_INTERVAL_MS = 2_000;

const OVERLAY_SETTLE_MS = 300;
const ROOT_PATHS = new Set([DASHBOARD_PATH, "/login"]);
const HISTORY_BOUNDARIES = new Set(["/login", "/index.html"]);
const OPEN_OVERLAY = ["dialog", "alertdialog", "menu", "listbox"].map((role) => `[role="${role}"][data-state="open"]`).join(",");

type BackHandler = () => "handled" | "exit";

export type HistoryEntry = { url: string | null; key: string };

type BackActions = {
  navigateHome: () => void;
  requestExit: () => void;
};

const handlers: BackHandler[] = [];
let overlayClosedAt = -Infinity;
let exitArmedAt = -Infinity;

export function useBackHandler(active: boolean, handler: BackHandler) {
  const onBack = useEffectEvent(handler);
  useEffect(() => {
    if (!active) return;
    const entry = () => onBack();
    handlers.push(entry);
    return () => {
      handlers.splice(handlers.indexOf(entry), 1);
    };
  }, [active]);
}

export function findBackTarget(entries: HistoryEntry[], currentIndex: number, pathname: string) {
  for (let index = currentIndex - 1; index >= 0; index -= 1) {
    const { url, key } = entries[index];
    if (!url) return null;
    const path = new URL(url).pathname;
    if (HISTORY_BOUNDARIES.has(path)) return null;
    if (path !== pathname) return key;
  }
  return null;
}

function closeTopOverlay() {
  if (document.fullscreenElement) {
    void document.exitFullscreen().catch(() => undefined);
    return true;
  }
  const open = [...document.querySelectorAll(OPEN_OVERLAY)].some((overlay) => overlay.checkVisibility());
  if (!open) return performance.now() - overlayClosedAt < OVERLAY_SETTLE_MS;
  overlayClosedAt = performance.now();
  document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  return true;
}

function goBack(navigateHome: () => void) {
  const { navigation } = window;
  const current = navigation?.currentEntry;
  const key = current ? findBackTarget(navigation.entries(), current.index, window.location.pathname) : null;
  if (!key) {
    navigateHome();
    return;
  }
  const { committed, finished } = navigation.traverseTo(key);
  committed?.catch(navigateHome);
  finished?.catch(() => undefined);
}

export function confirmExit() {
  const now = performance.now();
  const confirmed = now - exitArmedAt < EXIT_INTERVAL_MS;
  exitArmedAt = confirmed ? -Infinity : now;
  return confirmed;
}

export function handleBack({ navigateHome, requestExit }: BackActions) {
  if (!closeTopOverlay()) {
    const handler = handlers.at(-1);
    const atRoot = handler ? handler() === "exit" : ROOT_PATHS.has(window.location.pathname);
    if (atRoot) {
      requestExit();
      return;
    }
    if (!handler) goBack(navigateHome);
  }
  exitArmedAt = -Infinity;
}
