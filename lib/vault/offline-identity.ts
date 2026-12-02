import { isOfflineEnabled } from "./keyring-cache";

const KEY = "vault:offline-user";
const USER_ID = /^[A-Za-z0-9-]{1,128}$/;

export function rememberOfflineUser(userId: string): void {
  try {
    if (isOfflineEnabled()) localStorage.setItem(KEY, userId);
    else localStorage.removeItem(KEY);
  } catch {
    return;
  }
}

export function readOfflineUser(): string | null {
  try {
    const value = localStorage.getItem(KEY);
    return isOfflineEnabled() && value && USER_ID.test(value) ? value : null;
  } catch {
    return null;
  }
}

export function forgetOfflineUser(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    return;
  }
}

export function isAuthUnreachable(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return typeof error === "object" && error !== null && (error as { name?: unknown }).name === "AuthRetryableFetchError";
}
