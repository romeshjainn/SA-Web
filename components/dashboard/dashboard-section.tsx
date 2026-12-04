import { useId } from "react";
import { cn } from "@/lib/utils";

type DashboardSectionProps = {
  title: string;
  description?: string;
  action?: React.ReactNode;
} & React.ComponentProps<"section">;

export function DashboardSection({ title, description, action, className, children, ...props }: DashboardSectionProps) {
  const id = useId();

  return (
    <section aria-labelledby={id} className={cn("space-y-2.5", className)} {...props}>
      <div className="flex min-h-11 items-center justify-between gap-3 md:min-h-9">
        <div className="min-w-0">
          <h2 id={id} className="text-base font-semibold tracking-tight">
            {title}
          </h2>
          {description && <p className="text-xs text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export const dashboardListClass = "list-in divide-y overflow-hidden rounded-xl border bg-card shadow-card";

export const dashboardRowClass =
  "flex min-h-14 items-center gap-3 px-4 py-2.5 outline-none transition-colors duration-150 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset";
