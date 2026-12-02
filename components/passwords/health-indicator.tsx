import { CalendarClock, Copy, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { healthIssues, type CredentialHealth } from "@/lib/password-health";

type HealthIndicatorProps = { health?: Pick<CredentialHealth, "weak" | "reused" | "old">; display: "compact" | "text"; group?: boolean; className?: string };

const issueMeta = {
  weak: { label: "Weak", groupLabel: "Has a weak password", icon: ShieldAlert, text: "text-destructive" },
  reused: { label: "Reused", groupLabel: "Has a reused password", icon: Copy, text: "text-warning" },
  old: { label: "Old", groupLabel: "Has a password over a year old", icon: CalendarClock, text: "text-muted-foreground" },
};

export function HealthIndicator({ health, display, group = false, className }: HealthIndicatorProps) {
  const issues = healthIssues(health);
  if (issues.length === 0) return null;
  const visible = display === "compact" ? issues.slice(0, 1) : issues;
  const rest = issues.slice(visible.length);

  return (
    <span className={cn("flex shrink-0 flex-wrap items-center gap-x-2 text-xs font-medium", className)}>
      {visible.map((issue) => {
        const { icon: Icon, label, groupLabel, text } = issueMeta[issue];
        return (
          <span key={issue} className={cn("flex items-center gap-1", text)}>
            <Icon className="size-3.5 shrink-0" aria-hidden />
            <span aria-hidden={group || undefined}>{label}</span>
            {group && <span className="sr-only">{groupLabel}</span>}
          </span>
        );
      })}
      {rest.length > 0 && <span className="sr-only">Also {rest.map((issue) => issueMeta[issue].label.toLowerCase()).join(" and ")}</span>}
    </span>
  );
}
