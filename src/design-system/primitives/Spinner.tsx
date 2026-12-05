import type { ComponentProps } from "react";
import { cx } from "../utils/cx";

const SIZES = { sm: 16, md: 20, lg: 28 } as const;

/** The spinning ring alone, decorative. Used inside Button and by Spinner. */
export function SpinnerGlyph({ size = "md", className }: { size?: keyof typeof SIZES; className?: string }) {
  const px = SIZES[size];
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      className={cx("shrink-0 animate-spin motion-reduce:animate-none", className)}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export interface SpinnerProps extends Omit<ComponentProps<"span">, "children"> {
  /** Screen-reader text announced by the status region. */
  label?: string;
  size?: keyof typeof SIZES;
}

/**
 * Loading indicator with role="status" and a visually hidden label.
 * Under prefers-reduced-motion the ring stops rotating (still visible).
 */
export function Spinner({ label = "Loading…", size = "md", className, ...rest }: SpinnerProps) {
  return (
    <span role="status" className={cx("inline-flex items-center text-muted", className)} {...rest}>
      <SpinnerGlyph size={size} />
      <span className="sr-only">{label}</span>
    </span>
  );
}
