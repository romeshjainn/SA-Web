"use client";

import { useSyncExternalStore } from "react";

/*
 * Shared store: one set of window/document listeners however many components ask.
 * "Obscured" = the tab is hidden or the window lost focus (app switcher, another window).
 */
let obscured = false;
const listeners = new Set<() => void>();

function set(next: boolean) {
  if (next === obscured) return;
  obscured = next;
  for (const listener of listeners) listener();
}

const onBlur = () => set(true);
const onFocus = () => set(document.visibilityState === "hidden");
const onVisibility = () => set(document.visibilityState === "hidden");

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) {
    obscured = document.visibilityState === "hidden";
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    }
  };
}

const getSnapshot = () => obscured;
const getServerSnapshot = () => false;

/**
 * True while the page is hidden or the window is blurred. Use it to blur revealed secrets on
 * app-switch so they don't appear in OS task-switcher previews or over-the-shoulder.
 */
export function usePrivacyBlur(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
