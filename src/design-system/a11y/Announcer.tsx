"use client";

import { createContext, use, useEffect, useMemo, useRef, type ReactNode } from "react";
import type { Announcer, Politeness } from "@/core/a11y/types";
import { cx } from "@/design-system/utils/cx";

/** Delay between clearing and re-setting the region so identical messages are re-announced. */
export const ANNOUNCE_DELAY_MS = 50;

export interface LiveRegionProps {
  politeness?: Politeness;
  /** Keep the region on screen (e.g. an inline status line). Default: visually hidden. */
  visible?: boolean;
  className?: string;
  children?: ReactNode;
}

/**
 * A live region: polite → role="status", assertive → role="alert". Mount it before content
 * changes — screen readers only announce updates to regions that already exist.
 */
export function LiveRegion({ politeness = "polite", visible = false, className, children }: LiveRegionProps) {
  return (
    <div
      role={politeness === "assertive" ? "alert" : "status"}
      aria-live={politeness}
      aria-atomic="true"
      className={cx(!visible && "sr-only", className)}
    >
      {children}
    </div>
  );
}

const AnnouncerContext = createContext<Announcer | null>(null);

/**
 * App-level announcer: two persistent, visually hidden live regions. `announce()` writes the DOM
 * directly (no re-render). Never announce secret values — announce the action ("Password copied").
 */
export function AnnouncerProvider({ children }: { children: ReactNode }) {
  const politeRef = useRef<HTMLDivElement>(null);
  const assertiveRef = useRef<HTMLDivElement>(null);
  const timers = useRef<Partial<Record<Politeness, ReturnType<typeof setTimeout>>>>({});

  const announcer = useMemo<Announcer>(
    () => ({
      announce(message, politeness = "polite") {
        const region = politeness === "assertive" ? assertiveRef.current : politeRef.current;
        if (!region) return;
        clearTimeout(timers.current[politeness]);
        region.textContent = "";
        timers.current[politeness] = setTimeout(() => {
          region.textContent = message;
        }, ANNOUNCE_DELAY_MS);
      },
    }),
    [],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => {
      clearTimeout(pending.polite);
      clearTimeout(pending.assertive);
    };
  }, []);

  return (
    <AnnouncerContext value={announcer}>
      {children}
      <div ref={politeRef} role="status" aria-live="polite" aria-atomic="true" className="sr-only" />
      <div ref={assertiveRef} role="alert" aria-live="assertive" aria-atomic="true" className="sr-only" />
    </AnnouncerContext>
  );
}

/** Returns the app announcer. Must be used inside <AnnouncerProvider>. */
export function useAnnounce(): Announcer["announce"] {
  const announcer = use(AnnouncerContext);
  if (!announcer) throw new Error("useAnnounce must be used inside <AnnouncerProvider>.");
  return announcer.announce;
}

/** The full `Announcer` object (for passing to non-React code). */
export function useAnnouncer(): Announcer {
  const announcer = use(AnnouncerContext);
  if (!announcer) throw new Error("useAnnouncer must be used inside <AnnouncerProvider>.");
  return announcer;
}
