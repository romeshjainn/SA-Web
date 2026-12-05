"use client";

import { SearchIcon } from "@/design-system/icons";
import { Kbd } from "@/design-system/primitives";
import { cx } from "@/design-system/utils/cx";
import { useIsApplePlatform } from "./use-platform";

export interface SearchTriggerProps {
  onOpen: () => void;
  /** Visible text after the icon. */
  label?: string;
  className?: string;
}

/**
 * Field-shaped button that opens the command palette. Shows the platform shortcut
 * (Ctrl K / ⌘ K); `aria-keyshortcuts` exposes it to assistive tech.
 */
export function SearchTrigger({ onOpen, label = "Search", className }: SearchTriggerProps) {
  const apple = useIsApplePlatform();
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+K Meta+K"
      className={cx(
        "group flex min-h-touch w-full items-center gap-3 rounded-md border border-border bg-raised px-3 text-left text-sm text-muted",
        "touch-manipulation transition-colors duration-[var(--pv-dur-fast)] ease-pv hover:border-border-strong hover:text-text",
        className,
      )}
    >
      <SearchIcon size={18} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <span aria-hidden="true" className="hidden shrink-0 items-center gap-1 sm:flex">
        <Kbd>{apple ? "⌘" : "Ctrl"}</Kbd>
        <Kbd>K</Kbd>
      </span>
    </button>
  );
}
