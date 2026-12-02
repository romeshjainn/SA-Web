import { Ban, CircleCheck, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatRelative } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { isUrgentAt, toLocalIso, type ShareView } from "@/components/shared/share-sync";

type ShareStatusBadgeProps = { view: ShareView; now: number; className?: string };

export function ShareStatusBadge({ view, now, className }: ShareStatusBadgeProps) {
  const { share, meta } = view;
  const urgent = isUrgentAt(view, now);

  if (share.status === "active") {
    if (meta.revokePending) {
      return <Badge className={cn("bg-warning/12 text-warning", className)}><Clock aria-hidden />Revoking…</Badge>;
    }
    return (
      <Badge
        className={cn("tabular-nums", urgent ? "bg-warning/12 text-warning" : "bg-success/10 text-success", className)}
      >
        {urgent ? <Clock aria-hidden /> : <CircleCheck aria-hidden />}
        Expires {formatRelative(share.link.expiresAt, toLocalIso(now))}
      </Badge>
    );
  }

  const label = share.status === "revoked" ? "Revoked" : meta.exhausted ? "View limit reached" : "Expired";
  return (
    <Badge variant="outline" className={cn("text-muted-foreground tabular-nums", className)}>
      <Ban aria-hidden />
      {label} {formatDate(share.endedAt ?? share.link.expiresAt)}
    </Badge>
  );
}
