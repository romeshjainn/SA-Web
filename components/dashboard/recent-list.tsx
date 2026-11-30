import Link from "next/link";
import type { RecentActivity, RecentItem } from "@/lib/selectors";
import { formatDateTime, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DashboardSection } from "@/components/dashboard/dashboard-section";

const activityLabel: Record<RecentActivity, string> = { added: "Added", updated: "Updated", opened: "Opened" };

type RecentListProps = {
  items: RecentItem[];
} & React.ComponentProps<"section">;

export function RecentList({ items, ...props }: RecentListProps) {
  return (
    <DashboardSection title="Recent activity" {...props}>
      <ul className="px-2 pb-2 md:px-3 md:pb-3">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                className="flex min-h-12 items-center gap-3 rounded-lg px-2 py-2 outline-none transition-colors duration-150 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg bg-current/10", item.tint)}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-sm font-medium">{item.title}</span>
                  <span className="truncate text-xs text-muted-foreground">
                    {activityLabel[item.activity]} · {item.section}
                  </span>
                </span>
                <time
                  dateTime={item.at}
                  title={formatDateTime(item.at)}
                  className="shrink-0 text-xs text-muted-foreground tabular-nums"
                >
                  {formatRelative(item.at)}
                </time>
              </Link>
            </li>
          );
        })}
      </ul>
    </DashboardSection>
  );
}
