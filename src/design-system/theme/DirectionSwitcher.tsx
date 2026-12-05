"use client";

import { useEffect, useSyncExternalStore } from "react";
import { SegmentedRadio, type SegmentedOption } from "./SegmentedRadio";
import { applyDirection, readDirection, subscribeDirection, writeDirection, type Direction } from "./theme-store";

const OPTIONS: readonly SegmentedOption<Direction>[] = [
  { value: "a", label: "A · Quiet Ledger" },
  { value: "b", label: "B · Instrument" },
  { value: "c", label: "C · Atelier" },
];

const serverDirection = (): Direction | null => null;

export interface DirectionSwitcherProps {
  /** Render even in production builds (e.g. the /design style page). */
  force?: boolean;
  className?: string;
}

/**
 * Dev-only switcher for the Phase 02 design-direction exploration. Persists `pv-direction` and
 * sets html[data-direction]; with no stored value the tokens' default (A) applies.
 * Renders nothing in production unless `force` is set.
 */
export function DirectionSwitcher({ force = false, className }: DirectionSwitcherProps) {
  const direction = useSyncExternalStore(subscribeDirection, readDirection, serverDirection);
  const enabled = force || process.env.NODE_ENV !== "production";

  useEffect(() => {
    if (enabled) applyDirection(readDirection());
  }, [enabled, direction]);

  if (!enabled) return null;
  return (
    <SegmentedRadio
      label="Design direction"
      value={direction ?? "a"}
      options={OPTIONS}
      onChange={writeDirection}
      className={className}
    />
  );
}
