"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarCheck } from "lucide-react";
import type { ExpiringItem } from "@/lib/selectors";
import { expiryToneClass, formatDate, plural } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DashboardSection } from "@/components/dashboard/dashboard-section";

type AttentionListProps = {
  items: ExpiringItem[];
  limit?: number;
} & React.ComponentProps<"section">;

function relativeLabel(days: number) {
  if (days === 0) return "Today";
  return days > 0 ? `in ${plural(days, "day")}` : `${plural(-days, "day")} ago`;
}

export function AttentionList({ items, limit = 6, ...props }: AttentionListProps) {
  const [expanded, setExpanded] = useState(false);
  const hidden = Math.max(0, items.length - limit);
  const visible = expanded ? items : items.slice(0, limit);

  return (
    <DashboardSection title="Needs attention" description="Expired, or due within your reminder window" {...props}>
      {items.length === 0 ? (
        <div className="flex items-center gap-3 px-4 pt-1 pb-4 md:px-5 md:pb-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success">
            <CalendarCheck className="size-5" aria-hidden />
          </span>
          <p className="text-sm text-muted-foreground">No renewals due. Upcoming expiry dates will show up here.</p>
        </div>
      ) : (
        <>
          <ul id="attention-items" className="px-2 pb-2 md:px-3 md:pb-3">
            {visible.map((item) => {
              const Icon = item.icon;
              const expired = item.status.tone === "expired";
              return (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="flex min-h-14 items-center gap-3 rounded-lg px-2 py-2 outline-none transition-colors duration-150 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Icon className="size-5" aria-hidden />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium">{item.title}</span>
                      <span className="truncate text-xs text-muted-foreground">{item.subtitle}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end gap-1">
                      <Badge
                        variant={expired ? "destructive" : "outline"}
                        className={cn(!expired && "border-transparent", !expired && expiryToneClass.soon)}
                      >
                        {expired ? "Expired" : "Expiring"}
                      </Badge>
                      <time
                        dateTime={item.date}
                        title={formatDate(item.date)}
                        className="font-mono text-xs text-muted-foreground tabular-nums"
                      >
                        {relativeLabel(item.status.days)}
                      </time>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {hidden > 0 && (
            <div className="border-t px-2 py-2 md:px-3">
              <Button
                variant="ghost"
                aria-expanded={expanded}
                aria-controls="attention-items"
                onClick={() => setExpanded((value) => !value)}
                className="h-11 w-full text-sm text-muted-foreground hover:text-foreground md:h-9"
              >
                {expanded ? "Show fewer" : `Show all ${items.length}`}
              </Button>
            </div>
          )}
        </>
      )}
    </DashboardSection>
  );
}
