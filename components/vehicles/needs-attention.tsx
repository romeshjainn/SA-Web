import { CircleAlert, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/format";
import { isMissingPaper, needsAttention, renewalToneStyles, type Renewal } from "@/lib/vehicles";

type NeedsAttentionProps = { renewals: Renewal[]; onEdit?: () => void } & React.ComponentProps<"section">;

export function NeedsAttention({ renewals, onEdit, className, ...props }: NeedsAttentionProps) {
  const urgent = renewals.filter(needsAttention);

  const missing = renewals.filter(isMissingPaper);

  if (urgent.length === 0 && missing.length > 0) {
    return (
      <p className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
        <CircleAlert className="size-4 shrink-0" aria-hidden />
        Dates not added: {missing.map((renewal) => renewal.label).join(", ")}
      </p>
    );
  }

  if (urgent.length === 0) {
    return (
      <p className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}>
        <CircleCheck className="size-4 text-success" aria-hidden />
        All renewals up to date
      </p>
    );
  }

  return (
    <section aria-labelledby="needs-attention-heading" className={cn("space-y-2.5", className)} {...props}>
      <h3 id="needs-attention-heading" className="text-base font-semibold">
        Needs attention
      </h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {urgent.map((renewal) => {
          const Icon = renewal.icon;
          const tone = renewalToneStyles[renewal.tone];
          return (
            <li key={renewal.key} className="relative flex min-h-14 items-center gap-3 rounded-xl border bg-card px-4 py-3">
              <Icon className={cn("size-4 shrink-0", tone.text)} aria-hidden />
              <div className="min-w-0 flex-1">
                {onEdit ? (
                  <button
                    type="button"
                    onClick={onEdit}
                    aria-label={`Update ${renewal.label}`}
                    className="block max-w-full truncate text-left text-sm font-medium after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
                  >
                    {renewal.label}
                  </button>
                ) : (
                  <p className="truncate text-sm font-medium">{renewal.label}</p>
                )}
                <p className="truncate font-mono text-xs text-muted-foreground tabular-nums">{formatDate(renewal.date)}</p>
              </div>
              <span className={cn("flex shrink-0 items-center gap-1.5 text-xs font-medium", tone.text)}>
                <span className={cn("size-1.5 rounded-full", tone.dot)} aria-hidden />
                {renewal.status}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
