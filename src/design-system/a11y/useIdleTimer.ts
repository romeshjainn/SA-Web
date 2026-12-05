"use client";

import { useEffect, useEffectEvent, useRef, useCallback } from "react";

const ACTIVITY_EVENTS = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"] as const;

export interface IdleTimerOptions {
  enabled?: boolean;
}

/**
 * Calls `onIdle` once after `ms` without activity (pointer, keyboard, wheel, touch). Background
 * tabs throttle timers, so when the page becomes visible again the elapsed time is re-checked and
 * `onIdle` fires immediately if the limit already passed. Used for vault auto-lock.
 * Returns `reset()` to restart the countdown manually (e.g. after unlocking).
 */
export function useIdleTimer(ms: number, onIdle: () => void, { enabled = true }: IdleTimerOptions = {}): () => void {
  const fireIdle = useEffectEvent(onIdle);
  const resetRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!enabled) {
      resetRef.current = () => {};
      return;
    }
    let lastActivity = Date.now();
    let fired = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const idle = () => {
      if (fired) return;
      fired = true;
      clearTimeout(timer);
      fireIdle();
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(idle, ms);
    };
    const onActivity = () => {
      lastActivity = Date.now();
      fired = false;
      schedule();
    };
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (Date.now() - lastActivity >= ms) idle();
      else onActivity();
    };

    resetRef.current = onActivity;
    schedule();
    for (const name of ACTIVITY_EVENTS) window.addEventListener(name, onActivity, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timer);
      for (const name of ACTIVITY_EVENTS) window.removeEventListener(name, onActivity);
      document.removeEventListener("visibilitychange", onVisibility);
      resetRef.current = () => {};
    };
  }, [ms, enabled]);

  return useCallback(() => resetRef.current(), []);
}
