import { cn } from "@/lib/utils";

type DashboardSectionProps = {
  title: string;
  description?: string;
} & React.ComponentProps<"section">;

export function DashboardSection({ title, description, className, children, ...props }: DashboardSectionProps) {
  return (
    <section className={cn("rounded-xl border bg-card shadow-card", className)} {...props}>
      <div className="px-4 pt-4 pb-2 md:px-5 md:pt-5">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
