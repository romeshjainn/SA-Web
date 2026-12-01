"use client";

import { useSyncExternalStore } from "react";
import { todayIso } from "@/lib/format";

function subscribe(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  document.addEventListener("visibilitychange", onChange);
  window.addEventListener("focus", onChange);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
    window.removeEventListener("focus", onChange);
  };
}

export function useToday() {
  return useSyncExternalStore(subscribe, todayIso, todayIso);
}
