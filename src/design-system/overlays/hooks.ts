"use client";

import { useSyncExternalStore } from "react";

/** Subscribes to a media query; `false` during SSR (mobile-first default). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window.matchMedia !== "function") return () => {};
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => (typeof window.matchMedia === "function" ? window.matchMedia(query).matches : false),
    () => false,
  );
}

const noopSubscribe = () => () => {};

/** True after hydration on the client; portals need `document`. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** Desktop breakpoint shared by Sheet and CommandPalette (md = 768px). */
export const DESKTOP_QUERY = "(min-width: 48rem)";
