"use client";

import { useCallback, useSyncExternalStore } from "react";

function getQuery(query: string): MediaQueryList | null {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" ? window.matchMedia(query) : null;
  } catch {
    return null;
  }
}

/**
 * Live `matchMedia` result. Returns `serverValue` (default false) during SSR and hydration,
 * then the real value; re-renders when the query starts or stops matching.
 */
export function useMediaQuery(query: string, serverValue = false): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = getQuery(query);
      if (!list) return () => {};
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );
  const getSnapshot = () => getQuery(query)?.matches ?? serverValue;
  const getServerSnapshot = () => serverValue;
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** True when the person asked the OS to reduce motion. Pair with instant/fade alternatives. */
export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}
