import type { ReactNode } from "react";
import type { SyncStatus } from "@/core/sync/types";
import { cx } from "@/design-system/utils/cx";
import { AlertIcon, BranchIcon, CloudCheckIcon, CloudOffIcon, ClockIcon } from "@/design-system/icons";

export interface SyncStatusPillProps {
  status: SyncStatus;
  /** Changes waiting to sync (shown for "pending" and "offline"). */
  pending?: number;
  className?: string;
}

const STYLE: Record<SyncStatus, { icon: ReactNode; tone: string }> = {
  online: { icon: <CloudCheckIcon size={16} />, tone: "bg-success-soft text-success" },
  offline: { icon: <CloudOffIcon size={16} />, tone: "bg-sunken text-muted" },
  pending: { icon: <ClockIcon size={16} />, tone: "bg-accent-soft text-accent" },
  failed: { icon: <AlertIcon size={16} />, tone: "bg-danger-soft text-danger" },
  conflict: { icon: <BranchIcon size={16} />, tone: "bg-warning-soft text-warning" },
  partial: { icon: <AlertIcon size={16} />, tone: "bg-warning-soft text-warning" },
};

/** Short, tooltip-free label for a sync status. Exported so other surfaces reuse the same copy. */
export function syncStatusLabel(status: SyncStatus, pending = 0): string {
  switch (status) {
    case "online":
      return "Synced";
    case "offline":
      return pending > 0 ? `Offline · ${pending} waiting` : "Offline";
    case "pending":
      return pending > 0 ? `${pending} waiting to sync` : "Syncing…";
    case "failed":
      return "Sync failed";
    case "conflict":
      return "Needs review";
    case "partial":
      return "Partly synced";
  }
}

export function SyncStatusPill({ status, pending = 0, className }: SyncStatusPillProps) {
  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      data-status={status}
      className={cx(
        "inline-flex min-h-7 items-center gap-1.5 rounded-pill px-2.5 text-xs font-medium tabular",
        STYLE[status].tone,
        className,
      )}
    >
      {STYLE[status].icon}
      <span>{syncStatusLabel(status, pending)}</span>
    </span>
  );
}
