import { cn } from "@/lib/utils";
import { shareStatsOf, type ShareView } from "@/components/shared/share-sync";

type ShareStatsProps = { views: ShareView[]; now: number };

function Count({ value, tone = "text-foreground" }: { value: number; tone?: string }) {
  return <span className={cn("font-mono font-medium tabular-nums", tone)}>{value}</span>;
}

export function ShareStats({ views, now }: ShareStatsProps) {
  const { active, urgent, views: total } = shareStatsOf(views, now);

  return (
    <p className="text-sm text-muted-foreground">
      <Count value={active} /> active {active === 1 ? "link" : "links"}
      {urgent > 0 && (
        <>
          {" · "}
          <Count value={urgent} tone="text-warning" /> expiring within 24h
        </>
      )}
      {" · "}
      <Count value={total} /> {total === 1 ? "view" : "views"} on active links
    </p>
  );
}
