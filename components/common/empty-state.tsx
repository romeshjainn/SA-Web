import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
};

export function EmptyState({ icon: Icon, title, description, children, className }: EmptyStateProps) {
  return (
    <section className={cn("flex flex-col items-center rounded-xl border border-dashed bg-subtle px-6 py-12 text-center md:py-16", className)}>
      <span className="relative flex size-24 items-center justify-center" aria-hidden>
        <span className="absolute h-16 w-20 -rotate-8 rounded-2xl border border-primary/15 bg-primary/5" />
        <span className="absolute h-16 w-20 rotate-6 rounded-2xl border border-primary/15 bg-primary/10" />
        <span className="relative flex size-14 items-center justify-center rounded-2xl bg-linear-to-br from-hero-from to-hero-to text-hero-foreground shadow-card">
          <Icon className="size-7" />
        </span>
      </span>
      <h2 className="mt-4 text-base font-semibold tracking-tight">{title}</h2>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </section>
  );
}
