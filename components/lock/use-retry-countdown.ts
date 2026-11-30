"use client";

import { useEffect, useState } from "react";
import { BACKOFF_MAX_MS } from "@/lib/vault/backoff";

export function useRetryCountdown(retryAt: number | null): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (retryAt === null) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= retryAt) window.clearInterval(id);
    };
    const id = window.setInterval(tick, 250);
    const first = window.setTimeout(tick, 0);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(first);
    };
  }, [retryAt]);

  if (retryAt === null) return 0;
  return Math.min(Math.max(0, Math.ceil((retryAt - now) / 1000)), BACKOFF_MAX_MS / 1000);
}
