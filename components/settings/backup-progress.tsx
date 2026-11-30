import { cn } from "@/lib/utils";
import type { BackupPhase, BackupProgress as Progress } from "@/lib/backup";
import { percent, usageSegments } from "@/components/settings/settings-format";

const SEGMENTS = 24;

const PHASE_LABELS: Record<"export" | "restore", Record<BackupPhase, string>> = {
  export: {
    verifying: "Checking your vault",
    items: "Packing items",
    attachments: "Packing files",
    finalizing: "Sealing backup",
    done: "Backup ready",
  },
  restore: {
    verifying: "Checking backup",
    items: "Restoring items",
    attachments: "Restoring files",
    finalizing: "Finishing up",
    done: "Restore finished",
  },
};

const PHASE_WEIGHT: Record<BackupPhase, [number, number]> = {
  verifying: [0, 10],
  items: [10, 50],
  attachments: [50, 95],
  finalizing: [95, 100],
  done: [100, 100],
};

const RESTORE_PHASE_WEIGHT: Record<BackupPhase, [number, number]> = {
  ...PHASE_WEIGHT,
  attachments: [10, 50],
  items: [50, 95],
};

export function overallPercent(progress: Progress, kind: "export" | "restore" = "export") {
  const [start, end] = (kind === "restore" ? RESTORE_PHASE_WEIGHT : PHASE_WEIGHT)[progress.phase];
  const fraction = progress.total > 0 ? Math.min(1, progress.done / progress.total) : 1;
  return Math.round(start + (end - start) * fraction);
}

type BackupProgressProps = {
  kind: "export" | "restore";
  progress: Progress | null;
  className?: string;
};

export function BackupProgress({ kind, progress, className }: BackupProgressProps) {
  const value = progress ? overallPercent(progress, kind) : 0;
  const label = progress ? PHASE_LABELS[kind][progress.phase] : kind === "export" ? "Unlocking your keys" : "Reading backup";
  const filled = usageSegments(value, 100, SEGMENTS);
  const showCount = progress && (progress.phase === "items" || progress.phase === "attachments") && progress.total > 0;

  return (
    <div className={cn("space-y-2.5 rounded-lg border bg-subtle px-3 py-3", className)}>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <p className="font-medium" aria-live="polite">
          {label}
        </p>
        <p className="font-mono text-xs text-muted-foreground tabular-nums">
          {showCount ? `${progress.done}/${progress.total}` : `${percent(value, 100)}%`}
        </p>
      </div>
      <div className="flex gap-0.5" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
        {Array.from({ length: SEGMENTS }, (_, index) => (
          <span
            key={index}
            className={cn("h-1.5 flex-1 rounded-xs transition-colors duration-200", index < filled ? "bg-cat-contact" : "bg-muted")}
          />
        ))}
      </div>
    </div>
  );
}
