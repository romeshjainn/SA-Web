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
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {moduleNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex min-h-14 items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5 shadow-card outline-none transition-colors duration-150 hover:border-foreground/15 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg bg-current/10", item.tint)}>
                  <Icon className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span>
                {counts[item.href] !== undefined && (
                  <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">{counts[item.href]}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
