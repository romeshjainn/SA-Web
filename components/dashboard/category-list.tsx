import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { moduleNavItems, navGroups } from "@/lib/nav";
import { DashboardSection, dashboardListClass } from "@/components/dashboard/dashboard-section";

type CategoryListProps = {
  counts: Record<string, number>;
  className?: string;
};

const linkClass = "outline-none transition-colors duration-150 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring";

export function CategoryList({ counts, className }: CategoryListProps) {
  return (
    <DashboardSection title="Categories" className={className}>
      <ul className="grid grid-cols-4 gap-1 rounded-xl border bg-card p-1.5 shadow-card md:grid-cols-6 lg:hidden">
        {moduleNavItems.map((item) => {
          const Icon = item.icon;
          const count = counts[item.href];
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-label={count === undefined ? item.label : `${item.label}, ${count}`}
                className={cn("flex h-full flex-col items-center gap-1.5 rounded-lg px-1 py-2 text-center", linkClass)}
              >
                <span className={cn("flex size-9 items-center justify-center rounded-lg bg-current/10", item.tint)}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="line-clamp-2 text-xs leading-tight font-medium">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="hidden gap-5 lg:grid">
        {navGroups.slice(1).map((group) => (
          <div key={group.label} className="space-y-1.5">
            <h3 className="px-1 text-xs font-medium text-muted-foreground">{group.label}</h3>
            <ul className={dashboardListClass}>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link href={item.href} className={cn("flex min-h-12 items-center gap-3 px-3 py-2 focus-visible:ring-inset", linkClass)}>
                      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg bg-current/10", item.tint)}>
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span>
                      {counts[item.href] !== undefined && (
                        <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{counts[item.href]}</span>
                      )}
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </DashboardSection>
  );
}
