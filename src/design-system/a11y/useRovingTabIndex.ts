"use client";

import { useCallback, useRef, useState, type KeyboardEvent } from "react";

export type RovingOrientation = "horizontal" | "vertical" | "grid";

export interface RovingTabIndexOptions {
  /** Number of items. */
  count: number;
  /** Default "horizontal". "grid" uses Left/Right for ±1 and Up/Down for ±columns. */
  orientation?: RovingOrientation;
  /** Required for "grid". */
  columns?: number;
  /** Wrap past the ends. Default true (grid: Left/Right wrap across rows, Up/Down never wrap). */
  wrap?: boolean;
  initialIndex?: number;
  /** Called after keyboard navigation moves the active item. */
  onNavigate?: (index: number) => void;
}

export interface RovingItemProps {
  tabIndex: 0 | -1;
  ref: (element: HTMLElement | null) => void;
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  onFocus: () => void;
}

export interface RovingTabIndex {
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  /** Spread onto each item: `<button {...getItemProps(i)} />`. */
  getItemProps: (index: number) => RovingItemProps;
}

function nextIndex(
  key: string,
  current: number,
  count: number,
  orientation: RovingOrientation,
  columns: number,
  wrap: boolean,
): number | null {
  const last = count - 1;
  const step = (delta: number) => {
    const target = current + delta;
    if (target < 0) return wrap ? last : 0;
    if (target > last) return wrap ? 0 : last;
    return target;
  };
  const vertical = (delta: number) => {
    const target = current + delta;
    return target < 0 || target > last ? current : target;
  };

  if (key === "Home") return 0;
  if (key === "End") return last;
  if (orientation === "horizontal") {
    if (key === "ArrowRight") return step(1);
    if (key === "ArrowLeft") return step(-1);
  } else if (orientation === "vertical") {
    if (key === "ArrowDown") return step(1);
    if (key === "ArrowUp") return step(-1);
  } else {
    if (key === "ArrowRight") return step(1);
    if (key === "ArrowLeft") return step(-1);
    if (key === "ArrowDown") return vertical(columns);
    if (key === "ArrowUp") return vertical(-columns);
  }
  return null;
}

/**
 * Roving tabindex for composite widgets (toolbars, listboxes, grids): exactly one item is in the
 * tab order; arrow keys move focus between items; Home/End jump to the ends.
 */
export function useRovingTabIndex({
  count,
  orientation = "horizontal",
  columns = 1,
  wrap = true,
  initialIndex = 0,
  onNavigate,
}: RovingTabIndexOptions): RovingTabIndex {
  const [rawIndex, setActiveIndex] = useState(initialIndex);
  const items = useRef<(HTMLElement | null)[]>([]);
  const activeIndex = count === 0 ? 0 : Math.min(Math.max(rawIndex, 0), count - 1);

  const getItemProps = useCallback(
    (index: number): RovingItemProps => ({
      tabIndex: index === activeIndex ? 0 : -1,
      ref: (element) => {
        items.current[index] = element;
      },
      onFocus: () => setActiveIndex(index),
      onKeyDown: (event) => {
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const target = nextIndex(event.key, index, count, orientation, Math.max(1, columns), wrap);
        if (target === null) return;
        event.preventDefault();
        setActiveIndex(target);
        items.current[target]?.focus();
        onNavigate?.(target);
      },
    }),
    [activeIndex, count, orientation, columns, wrap, onNavigate],
  );

  return { activeIndex, setActiveIndex, getItemProps };
}
