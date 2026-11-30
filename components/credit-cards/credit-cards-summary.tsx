import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { plural } from "@/lib/format";
import { HEALTHY_UTILIZATION, amount, utilizationOf, utilizationTone } from "@/lib/credit-cards";
import { UtilizationMeter } from "@/components/credit-cards/utilization-meter";

type CreditCardsSummaryProps = { cards: CreditCard[]; showAmounts: boolean };

export function CreditCardsSummary({ cards, showAmounts }: CreditCardsSummaryProps) {
  const creditLimit = cards.reduce((sum, card) => sum + card.creditLimit, 0);
  const outstanding = cards.reduce((sum, card) => sum + card.outstanding, 0);
  const used = utilizationOf({ creditLimit, outstanding });
  const tone = utilizationTone(used);

  return (
    <section aria-label="Summary" className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-card md:p-5">
      <div>
        <p className="text-xs text-muted-foreground">Total outstanding</p>
        <p
          key={String(showAmounts)}
          className="mt-1 font-mono text-metric tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
        >
          {amount(outstanding, showAmounts)}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">Across {plural(cards.length, "card")} · as of your last statements</p>
      </div>

      <div className="mt-auto space-y-1.5">
        <div className="flex justify-between text-xs">
          <span className="text-muted-foreground">Overall credit used</span>
          <span
            className={cn(
              "font-mono font-medium tabular-nums",
              tone === "medium" && "text-warning",
              tone === "high" && "text-destructive"
            )}
          >
            {Math.round(used)}%
          </span>
        </div>
        <UtilizationMeter value={used} label="Overall credit used" />
        <p className="text-xs text-muted-foreground">
          {tone === "low"
            ? `Under ${HEALTHY_UTILIZATION}% — good for your credit score.`
            : `Keeping this under ${HEALTHY_UTILIZATION}% helps your credit score.`}
        </p>
      </div>
    </section>
  );
}
