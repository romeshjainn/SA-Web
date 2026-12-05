"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "@/design-system/utils/cx";

export interface SegmentedOption<V extends string> {
  value: V;
  label: string;
  icon?: ReactNode;
}

interface SegmentedRadioProps<V extends string> {
  label: string;
  value: V;
  options: readonly SegmentedOption<V>[];
  onChange: (value: V) => void;
  /** Show only icons; labels stay available to assistive tech. */
  iconOnly?: boolean;
  className?: string;
}

/**
 * Compact segmented control with ARIA radiogroup semantics: one tab stop (the checked option),
 * arrow keys move and select (wrapping), Home/End jump to the ends. Private to the theme module.
 */
export function SegmentedRadio<V extends string>({
  label,
  value,
  options,
  onChange,
  iconOnly = false,
  className,
}: SegmentedRadioProps<V>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const checkedIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  function select(index: number) {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    refs.current[index]?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const last = options.length - 1;
    let next: number | null = null;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = checkedIndex >= last ? 0 : checkedIndex + 1;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = checkedIndex <= 0 ? last : checkedIndex - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
    }
    if (next === null) return;
    event.preventDefault();
    select(next);
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cx("inline-flex items-center gap-0.5 rounded-md border border-border bg-sunken p-0.5", className)}
    >
      {options.map((option, index) => {
        const checked = index === checkedIndex;
        return (
          <button
            key={option.value}
            ref={(element) => {
              refs.current[index] = element;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={iconOnly ? option.label : undefined}
            tabIndex={checked ? 0 : -1}
            onClick={() => select(index)}
            className={cx(
              "inline-flex min-h-touch min-w-touch touch-manipulation items-center justify-center gap-1.5 rounded-sm px-2.5 text-sm",
              "transition-colors duration-[var(--pv-dur-fast)] ease-pv",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
              checked ? "bg-raised text-text shadow-1" : "text-muted hover:text-text",
            )}
          >
            {option.icon}
            {iconOnly ? null : <span>{option.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
