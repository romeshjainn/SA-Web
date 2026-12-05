import type { ReactNode } from "react";
import { cx } from "@/design-system/utils/cx";
import { SpinnerGlyph } from "@/design-system/primitives";

export interface LoadingStateProps {
  /** Accessible label; also shown under the spinner. Default "Loading…". */
  label?: string;
  /** Skeleton slot: when given it replaces the spinner and keeps the final layout stable. */
  children?: ReactNode;
  className?: string;
}

/** Busy region. Prefer a skeleton (children) shaped like the content; the spinner is the fallback. */
export function LoadingState({ label = "Loading…", children, className }: LoadingStateProps) {
  if (children) {
    return (
      <div role="status" aria-busy="true" aria-live="polite" className={className}>
        <span className="sr-only">{label}</span>
        <div aria-hidden="true">{children}</div>
      </div>
    );
  }
  return (
    <div
      role="status"
      aria-busy="true"
      aria-live="polite"
      className={cx("flex flex-col items-center justify-center gap-3 px-4 py-12 text-muted", className)}
    >
      <SpinnerGlyph size="lg" />
      <span className="text-sm">{label}</span>
    </div>
  );
}
