import Link from "next/link";
import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { creditUsage, utilizationHint, utilizationTone, utilizationToneClass } from "@/lib/credit-cards";
import { plural } from "@/lib/format";
import { UtilizationMeter } from "@/components/credit-cards/utilization-meter";
import { Amount } from "@/components/money/amount";

type CreditUtilizationProps = { cards: CreditCard[]; show: boolean };

export function CreditUtilization({ cards, show }: CreditUtilizationProps) {
  const { limit, used, available, percent, uncounted } = creditUsage(cards);
  const tone = utilizationTone(percent);

  if (cards.length === 0) return null;

  if (limit === 0) {
    return (
      <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground shadow-card md:px-6">
        <Link href="/credit-cards" className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          Add your card limits
        </Link>{" "}
        to see how much credit you&apos;re using.
      </p>
    );
  }

  return (
    <section aria-labelledby="credit-utilization" className="space-y-3 rounded-xl border bg-card p-4 shadow-card md:p-6">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="credit-utilization" className="text-sm font-semibold tracking-tight">
            Credit utilization
          </h2>
          <p className={cn("mt-0.5 text-xs", utilizationToneClass[tone] ?? "text-muted-foreground")}>{utilizationHint[tone]}</p>
        </div>
        <p className={cn("shrink-0 font-mono text-2xl font-semibold tracking-tight tabular-nums", utilizationToneClass[tone])}>{Math.round(percent)}%</p>
      </div>
      <UtilizationMeter value={percent} label="Credit utilization" />
      <dl className="grid gap-1.5 sm:grid-cols-3 sm:gap-3">
        {[
          { label: "Used", value: used },
          { label: "Available", value: available },
          { label: "Total limit", value: limit },
        ].map((item) => (
          <div key={item.label} className="flex items-baseline justify-between gap-3 sm:block">
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="text-sm font-medium sm:mt-0.5 md:text-base">
              <Amount value={item.value} show={show} />
            </dd>
          </div>
        ))}
      </dl>
      {uncounted > 0 && <p className="text-xs text-muted-foreground">{plural(uncounted, "card")} without a limit not counted</p>}
    </section>
  );
}
