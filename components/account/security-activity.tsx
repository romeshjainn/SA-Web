import { History, RotateCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateTime, formatRelative } from "@/lib/format";
import { describeSecurityEvent, eventMeta } from "@/lib/auth/sessions";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { SecurityOverview } from "@/components/account/use-security-overview";

type SecurityActivityProps = {
  overview: SecurityOverview;
  onRetry: () => void;
};

export function SecurityActivity({ overview, onRetry }: SecurityActivityProps) {
  if (overview.status === "loading") {
    return (
      <div aria-busy="true" aria-label="Loading security activity">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex min-h-14 items-center gap-3.5 px-4 py-3 md:px-5">
            <Skeleton className="size-8 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-3 w-28" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (overview.status !== "ready" || overview.eventsFailed) {
    return (
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-3 px-4 py-3.5 md:px-5" role="alert">
        <p className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">
          {overview.status === "ended" ? "Sign in again to see recent activity." : "Recent activity couldn't be loaded."}
        </p>
        {overview.status !== "ended" && (
          <Button variant="outline" className="h-10 gap-1.5 md:h-8" onClick={onRetry}>
            <RotateCw aria-hidden />
            Retry
          </Button>
        )}
      </div>
    );
  }

  if (overview.events.length === 0) {
    return (
      <div className="flex min-h-14 items-center gap-3.5 px-4 py-3.5 md:px-5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <History className="size-4" aria-hidden />
        </span>
        <p className="text-sm text-muted-foreground">No security activity yet. Sign-ins, password changes and sign-outs will show up here.</p>
      </div>
    );
  }

  return (
    <ul className="divide-y" aria-label="Recent security activity">
      {overview.events.map((event) => {
        const { label, tone } = describeSecurityEvent(event.kind);
        const meta = eventMeta(event);
        const Icon = tone === "warning" ? ShieldAlert : ShieldCheck;
        return (
          <li key={event.id} className="flex min-h-14 items-center gap-3.5 px-4 py-3 md:px-5">
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg bg-current/10",
                tone === "warning" ? "text-warning" : "text-muted-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{label}</p>
              <p className="mt-0.5 truncate text-xs/5 text-muted-foreground">{meta || "Device not recorded"}</p>
            </div>
            <time dateTime={event.at} title={formatDateTime(event.at)} className="shrink-0 text-xs text-muted-foreground tabular-nums">
              {formatRelative(event.at)}
            </time>
          </li>
        );
      })}
    </ul>
  );
}
