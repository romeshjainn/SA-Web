import Link from "next/link";
import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { creditUsage, utilizationHint, utilizationTone, utilizationToneClass } from "@/lib/credit-cards";
import { plural } from "@/lib/format";
import { UtilizationMeter } from "@/components/credit-cards/utilization-meter";
import { Amount } from "@/components/money/amount";

type CreditUtilizationProps = { cards: CreditCard[]; show: boolean };

export function CreditUtilization({ cards, show }: CreditUtilizationProps) {
  const { limit, available, percent, uncounted } = creditUsage(cards);
  const tone = utilizationTone(percent);

  if (cards.length === 0) return null;

  if (limit === 0) {
    return (
      <p className="mt-1 text-sm text-muted-foreground">
        <Link href="/credit-cards" className="rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          Add your card limits
        </Link>{" "}
        to see how much credit you&apos;re using.
      </p>
    );
  }

  return (
    <div data-slot="credit-utilization" className="mt-2 max-w-xl space-y-1.5">
      <UtilizationMeter value={percent} label="Credit used" />
      <p className="text-xs text-muted-foreground">
        <span className={cn("font-medium", utilizationToneClass[tone])}>{Math.round(percent)}% of your credit used.</span>{" "}
        <Amount value={available} show={show} /> available of <Amount value={limit} show={show} />.
      </p>
      <p className={cn("text-xs", utilizationToneClass[tone] ?? "text-muted-foreground")}>{utilizationHint[tone]}</p>
      {uncounted > 0 && <p className="text-xs text-muted-foreground">{plural(uncounted, "card")} without a limit not counted</p>}
    </div>
  );
}
