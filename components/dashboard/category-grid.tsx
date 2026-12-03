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
      <ul className="list-in grid grid-cols-2 gap-2.5">
        {moduleNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className="press flex h-full min-h-16 items-center gap-3 rounded-xl border bg-card p-3 shadow-card outline-none transition-colors duration-150 hover:border-foreground/15 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg bg-current/10", item.tint)}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm leading-tight font-medium">{item.label}</span>
                  {counts[item.href] !== undefined && (
                    <span className="mt-0.5 block font-mono text-xs text-muted-foreground tabular-nums">{counts[item.href]}</span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
