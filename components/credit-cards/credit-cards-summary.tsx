import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { plural } from "@/lib/format";
import { sumMoney } from "@/lib/money";
import { amount, creditUsage, utilizationHint, utilizationTone, utilizationToneClass } from "@/lib/credit-cards";
import { UtilizationMeter } from "@/components/credit-cards/utilization-meter";

type CreditCardsSummaryProps = { cards: CreditCard[]; showAmounts: boolean };

export function CreditCardsSummary({ cards, showAmounts }: CreditCardsSummaryProps) {
  const outstanding = sumMoney(cards.map((card) => card.outstanding));
  const { limit, available, percent: used } = creditUsage(cards);
  const hasLimit = limit > 0;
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
        <p className="mt-0.5 text-xs text-muted-foreground">
          Across {plural(cards.length, "card")}
          {hasLimit && (
            <>
              {" · "}
              <span className="font-mono tabular-nums">{amount(available, showAmounts)}</span> available
            </>
          )}
        </p>
      </div>

      {hasLimit && (
        <div className="mt-auto space-y-1.5">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Overall credit used</span>
            <span
              className={cn("font-mono font-medium tabular-nums", utilizationToneClass[tone])}
            >
              {Math.round(used)}%
            </span>
          </div>
          <UtilizationMeter value={used} label="Overall credit used" />
          <p className="text-xs text-muted-foreground">
            {utilizationHint[tone]}
          </p>
        </div>
      )}
    </section>
  );
}
