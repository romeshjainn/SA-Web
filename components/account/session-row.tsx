import { Laptop, Loader2, LogOut, MapPin, Monitor, Smartphone, Tablet } from "lucide-react";
import type { SessionView } from "@/lib/auth/sessions";
import type { DeviceKind } from "@/lib/sharing/device";
import { formatDateTime, formatRelative } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const ICONS: Record<DeviceKind, typeof Laptop> = { phone: Smartphone, tablet: Tablet, desktop: Laptop, unknown: Monitor };

type SessionRowProps = {
  session: SessionView;
  revoking?: boolean;
  disabled?: boolean;
  onRevoke?: (session: SessionView) => void;
};

export function SessionRow({ session, revoking = false, disabled = false, onRevoke }: SessionRowProps) {
  const Icon = ICONS[session.kind];
  return (
    <li className="flex min-h-16 flex-wrap items-center gap-x-3.5 gap-y-2 px-4 py-3 md:px-5" aria-busy={revoking || undefined}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 basis-48">
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-sm font-medium">{session.device}</p>
          {session.current && (
            <Badge variant="outline" className="shrink-0 border-info/25 bg-info/10 text-info">
              This device
            </Badge>
          )}
        </div>
        <p className="mt-0.5 text-xs/5 text-muted-foreground">
          {session.current ? "Active now" : session.lastActiveAt ? `Active ${formatRelative(session.lastActiveAt)}` : "Activity unknown"}
          {session.signedInAt && (
            <>
              {" · "}
              <time dateTime={session.signedInAt} title={formatDateTime(session.signedInAt)}>
                Signed in {formatRelative(session.signedInAt)}
              </time>
            </>
          )}
        </p>
        {(session.location || session.ip) && (
          <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-2 text-xs/5 text-muted-foreground">
            {session.location && (
              <span className="inline-flex min-w-0 items-center gap-1">
                <MapPin className="size-3 shrink-0" aria-hidden />
                <span className="truncate">{session.location} (approximate)</span>
              </span>
            )}
            {session.ip && <span className="font-mono tabular-nums">IP {session.ip}</span>}
          </p>
        )}
      </div>
      {!session.current && onRevoke && (
        <Button
          variant="outline"
          className="h-11 shrink-0 gap-1.5 md:h-8"
          disabled={disabled || revoking}
          onClick={() => onRevoke(session)}
          aria-label={`Sign out ${session.device}`}
        >
          {revoking ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : <LogOut aria-hidden />}
          {revoking ? "Signing out…" : "Sign out"}
        </Button>
      )}
    </li>
  );
}
