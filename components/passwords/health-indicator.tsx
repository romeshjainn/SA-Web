import { cn } from "@/lib/utils";
import { healthIssues, type CredentialHealth } from "@/lib/password-health";

type HealthIndicatorProps = { health?: Pick<CredentialHealth, "weak" | "reused" | "old">; display: "dots" | "text"; group?: boolean; className?: string };

const issueMeta = {
  weak: { label: "Weak password", groupLabel: "Has a weak password", dot: "bg-destructive", text: "text-destructive" },
  reused: { label: "Reused password", groupLabel: "Has a reused password", dot: "bg-warning", text: "text-warning" },
  old: { label: "Password over a year old", groupLabel: "Has a password over a year old", dot: "bg-muted-foreground", text: "text-muted-foreground" },
};

const shortLabel = { weak: "Weak", reused: "Reused", old: "Old" };

export function HealthIndicator({ health, display, group = false, className }: HealthIndicatorProps) {
  const issues = healthIssues(health);
  if (issues.length === 0) return null;

  if (display === "dots") {
    return (
      <span className={cn("flex shrink-0 items-center gap-1", className)}>
        {issues.map((issue) => (
          <span
            key={issue}
            role="img"
            aria-label={group ? issueMeta[issue].groupLabel : issueMeta[issue].label}
            className={cn("size-1.5 rounded-full", issueMeta[issue].dot)}
          />
        ))}
      </span>
    );
  }

  return (
    <span className={cn("flex flex-wrap items-center gap-x-2 text-xs", className)}>
      {issues.map((issue) => (
        <span key={issue} className={cn("flex items-center gap-1", issueMeta[issue].text)}>
          <span className="size-1.5 rounded-full bg-current" aria-hidden />
          {shortLabel[issue]}
        </span>
      ))}
    </span>
  );
}
