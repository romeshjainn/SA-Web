import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const groupCard = cva("divide-y overflow-hidden rounded-xl border bg-card shadow-card", {
  variants: {
    tone: {
      default: "",
      destructive: "border-destructive/25",
    },
  },
  defaultVariants: { tone: "default" },
});

type SettingsGroupProps = VariantProps<typeof groupCard> & {
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
};

export function SettingsGroup({ title, description, tone, className, children }: SettingsGroupProps) {
  return (
    <section className={cn("space-y-1.5", className)}>
      <div className="px-1">
        <h3 className={cn("text-sm font-semibold tracking-tight", tone === "destructive" && "text-destructive")}>{title}</h3>
        {description && <p className="mt-0.5 text-xs/5 text-muted-foreground">{description}</p>}
      </div>
      <div className={groupCard({ tone })}>{children}</div>
    </section>
  );
}
