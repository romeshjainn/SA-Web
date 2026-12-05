import {
  DIRECTION_STORAGE_KEY,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from "./theme-script";

/**
 * Tiny external stores for the theme preference, the OS colour scheme and the dev-only design
 * direction. Read through `useSyncExternalStore` so server render and hydration agree
 * (server snapshot = "system" / no direction) and every tab stays in sync via the `storage` event.
 * Values are non-sensitive UI preferences; storage access is always wrapped in try/catch.
 */

export type Direction = "a" | "b" | "c";

const DARK_QUERY = "(prefers-color-scheme: dark)";
const CHANGE_EVENT = "pv-preference-change";

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode, quota): the in-memory DOM state still updates.
  }
}

function subscribeStorageKey(key: string, onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) onChange();
  };
  const onLocal = (event: Event) => {
    if ((event as CustomEvent<string>).detail === key) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(CHANGE_EVENT, onLocal);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(CHANGE_EVENT, onLocal);
  };
}

function notifyLocal(key: string): void {
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: key }));
}

/* ---------- theme preference ---------- */

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "system" || value === "light" || value === "dark";
}

export function readThemePreference(): ThemePreference {
  const value = readStorage(THEME_STORAGE_KEY);
  return isThemePreference(value) ? value : "system";
}

export function writeThemePreference(preference: ThemePreference): void {
  writeStorage(THEME_STORAGE_KEY, preference);
  notifyLocal(THEME_STORAGE_KEY);
}

export const subscribeThemePreference = (onChange: () => void) =>
  subscribeStorageKey(THEME_STORAGE_KEY, onChange);

/* ---------- OS colour scheme ---------- */

export function readSystemDark(): boolean {
  try {
    return window.matchMedia(DARK_QUERY).matches;
  } catch {
    return false;
  }
}

export function subscribeSystemDark(onChange: () => void): () => void {
  let query: MediaQueryList;
  try {
    query = window.matchMedia(DARK_QUERY);
  } catch {
    return () => {};
  }
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

export function resolveTheme(preference: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (preference === "system") return systemDark ? "dark" : "light";
  return preference;
}

/** Mirrors the bootstrap script: html[data-theme] + color-scheme. */
export function applyTheme(theme: ResolvedTheme): void {
  const root = document.documentElement;
  if (root.getAttribute("data-theme") !== theme) root.setAttribute("data-theme", theme);
  root.style.colorScheme = theme;
}

/* ---------- design direction (dev exploration only) ---------- */

export function isDirection(value: unknown): value is Direction {
  return value === "a" || value === "b" || value === "c";
}

export function readDirection(): Direction | null {
  const value = readStorage(DIRECTION_STORAGE_KEY);
  return isDirection(value) ? value : null;
}

export function writeDirection(direction: Direction): void {
  writeStorage(DIRECTION_STORAGE_KEY, direction);
  notifyLocal(DIRECTION_STORAGE_KEY);
}

export const subscribeDirection = (onChange: () => void) =>
  subscribeStorageKey(DIRECTION_STORAGE_KEY, onChange);

export function applyDirection(direction: Direction | null): void {
  const root = document.documentElement;
  if (direction) root.setAttribute("data-direction", direction);
  else root.removeAttribute("data-direction");
}
