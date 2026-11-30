import { cn } from "@/lib/utils";
import { formatDate, formatRelative } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { isUrgentAt, toLocalIso, type ShareView } from "@/components/shared/share-sync";

type ShareStatusBadgeProps = { view: ShareView; now: number; className?: string };

export function ShareStatusBadge({ view, now, className }: ShareStatusBadgeProps) {
  const { share, meta } = view;

  if (share.status === "active") {
    if (meta.revokePending) {
      return <Badge className={cn("bg-warning/12 text-warning", className)}>Revoking…</Badge>;
    }
    return (
      <Badge
        className={cn("tabular-nums", isUrgentAt(view, now) ? "bg-warning/12 text-warning" : "bg-success/10 text-success", className)}
      >
        Expires {formatRelative(share.link.expiresAt, toLocalIso(now))}
      </Badge>
    );
  }

  const label = share.status === "revoked" ? "Revoked" : meta.exhausted ? "View limit reached" : "Expired";
  return (
    <Badge variant="outline" className={cn("text-muted-foreground tabular-nums", className)}>
      {label} {formatDate(share.endedAt ?? share.link.expiresAt)}
    </Badge>
  );
}
