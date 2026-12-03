import Link from "next/link";
import { cn } from "@/lib/utils";

export type HomeKpi = { label: string; value: string; note: string; href: string; tone?: "warning" | "destructive" };

const toneClass = { warning: "text-warning", destructive: "text-destructive" };

export function HomeKpis({ items }: { items: HomeKpi[] }) {
  return (
    <section aria-label="Summary" className="overflow-hidden rounded-2xl border bg-card shadow-card">
      <ul className="grid grid-cols-3 divide-x">
        {items.map(({ label, value, note, href, tone }) => (
          <li key={label} className="min-w-0">
            <Link
              href={href}
              className="flex h-full flex-col px-3 py-4 outline-none transition-colors duration-150 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:px-6 md:py-5"
            >
              <span className="text-xs font-medium text-muted-foreground md:text-sm">{label}</span>
              <span className="mt-auto pt-1 text-metric tabular-nums">{value}</span>
              <span className={cn("mt-0.5 text-xs", tone ? cn("font-medium", toneClass[tone]) : "text-muted-foreground")}>{note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
