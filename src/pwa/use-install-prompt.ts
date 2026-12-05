"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";

/** Chromium-only event; not in lib.dom. */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type InstallOutcome = "accepted" | "dismissed" | "unavailable";

export interface InstallPromptState {
  /** The browser offered a native install prompt (Chromium `beforeinstallprompt`). */
  canPrompt: boolean;
  /** Running as an installed app (display-mode standalone or iOS `navigator.standalone`). */
  isStandalone: boolean;
  /** iOS/iPadOS Safari: no prompt API, the user installs via Share → Add to Home Screen. */
  isIosSafari: boolean;
  promptInstall: () => Promise<InstallOutcome>;
}

const STANDALONE_QUERY = "(display-mode: standalone)";
const IOS_DEVICE = /iPhone|iPad|iPod/;
const IOS_OTHER_BROWSER = /CriOS|FxiOS|EdgiOS|OPiOS|GSA\//;

/** True for Safari on iPhone/iPad (iPadOS reports a Mac UA but has touch points). */
export function detectIosSafari(userAgent: string, maxTouchPoints: number): boolean {
  const ios = IOS_DEVICE.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  return ios && /Safari/.test(userAgent) && !IOS_OTHER_BROWSER.test(userAgent);
}

export function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || (window.matchMedia?.(STANDALONE_QUERY).matches ?? false);
}

function subscribeStandalone(onChange: () => void): () => void {
  const query = window.matchMedia?.(STANDALONE_QUERY);
  query?.addEventListener("change", onChange);
  window.addEventListener("appinstalled", onChange);
  return () => {
    query?.removeEventListener("change", onChange);
    window.removeEventListener("appinstalled", onChange);
  };
}

const subscribeNothing = () => () => {};
const getIosSafari = () => detectIosSafari(navigator.userAgent, navigator.maxTouchPoints ?? 0);
const getFalse = () => false;

/**
 * Captures `beforeinstallprompt` (preventing the mini-infobar so the app shows its own calm
 * prompt) and exposes install state. Server render and first client render report "not
 * installable", so there is no hydration mismatch.
 */
export function useInstallPrompt(): InstallPromptState {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const isStandalone = useSyncExternalStore(subscribeStandalone, detectStandalone, getFalse);
  const isIosSafari = useSyncExternalStore(subscribeNothing, getIosSafari, getFalse);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setDeferred(null);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<InstallOutcome> => {
    if (!deferred) return "unavailable";
    // A captured event can be prompted only once.
    setDeferred(null);
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    return outcome;
  }, [deferred]);

  return { canPrompt: deferred !== null && !isStandalone, isStandalone, isIosSafari, promptInstall };
}
