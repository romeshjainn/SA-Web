import { cx } from "@/design-system/utils/cx";
import { AlertIcon, CheckIcon } from "@/design-system/icons";
import { SpinnerGlyph } from "@/design-system/primitives";

export type SaveStatus = "idle" | "saving" | "saved" | "failed";

export interface SaveIndicatorProps {
  status: SaveStatus;
  className?: string;
}

const COPY: Record<Exclude<SaveStatus, "idle">, string> = {
  saving: "Saving…",
  saved: "Saved",
  failed: "Not saved",
};

/**
 * Small inline save status. The live region stays mounted (even when idle) so each change is
 * announced politely.
 */
export function SaveIndicator({ status, className }: SaveIndicatorProps) {
  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={cx(
        "inline-flex min-h-6 items-center gap-1.5 text-sm",
        status === "failed" ? "text-danger" : status === "saved" ? "text-success" : "text-muted",
        className,
      )}
    >
      {status === "saving" ? <SpinnerGlyph size="sm" /> : null}
      {status === "saved" ? <CheckIcon size={16} /> : null}
      {status === "failed" ? <AlertIcon size={16} /> : null}
      {status === "idle" ? null : <span>{COPY[status]}</span>}
    </span>
  );
}
