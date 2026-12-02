import Link from "next/link";
import { cn } from "@/lib/utils";
import { moduleNavItems } from "@/lib/nav";

type CategoryGridProps = {
  counts: Record<string, number>;
};

export function CategoryGrid({ counts }: CategoryGridProps) {
  return (
    <section aria-labelledby="categories-heading" className="space-y-2.5">
      <h2 id="categories-heading" className="text-base font-semibold tracking-tight">
        Categories
      </h2>
      <ul className="list-in grid grid-cols-3 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {moduleNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="press flex min-h-24 flex-col items-center justify-center gap-2 rounded-xl border bg-card px-2 py-2.5 text-center sm:min-h-14 sm:flex-row sm:text-left shadow-card outline-none transition-colors duration-150 hover:border-foreground/15 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg bg-current/10", item.tint)}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 text-xs font-medium sm:flex-1 sm:truncate sm:text-sm">{item.label}</span>
                {counts[item.href] !== undefined && (
                  <span className="hidden shrink-0 font-mono text-xs text-muted-foreground tabular-nums sm:inline">{counts[item.href]}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
