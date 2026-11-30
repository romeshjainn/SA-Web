import { Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { lastFour } from "@/lib/format";
import { amount } from "@/lib/credit-cards";

const SEGMENTS = 20;

type SpendingBreakdownProps = { cards: CreditCard[]; showAmounts: boolean };

export function SpendingBreakdown({ cards, showAmounts }: SpendingBreakdownProps) {
  const total = cards.reduce((sum, card) => sum + card.outstanding, 0);
  const rows = cards
    .filter((card) => card.outstanding > 0)
    .sort((a, b) => b.outstanding - a.outstanding)
    .map((card) => ({ card, share: total > 0 ? (card.outstanding / total) * 100 : 0 }));

  return (
    <section aria-labelledby="spending-by-card" className="flex flex-col rounded-xl border bg-card p-4 shadow-card md:p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="spending-by-card" className="text-base font-semibold tracking-tight">
          Spending by card
        </h2>
        <p className="text-xs text-muted-foreground">This cycle</p>
      </div>

      {rows.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
          <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <Wallet className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-medium">No spending yet</p>
          <p className="text-xs text-muted-foreground">Nothing is outstanding on your cards.</p>
        </div>
      ) : (
        <ul className="mt-3 space-y-3.5">
          {rows.map(({ card, share }) => (
            <li key={card.id} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">
                  <span className="font-medium">{card.nickname}</span>
                  <span className="font-mono text-xs text-muted-foreground tabular-nums"> ·{lastFour(card.number)}</span>
                </span>
                <span className="shrink-0 font-mono tabular-nums">{amount(card.outstanding, showAmounts)}</span>
              </div>
              <div className="flex items-center gap-2">
                <div
                  role="meter"
                  aria-label={`${card.nickname} share of spending`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(share)}
                  className="flex flex-1 gap-0.5"
                >
                  {Array.from({ length: SEGMENTS }, (_, index) => (
                    <span
                      key={index}
                      className={cn("h-1.5 flex-1 rounded-full", index < Math.ceil((share / 100) * SEGMENTS) ? "bg-primary/70" : "bg-muted")}
                    />
                  ))}
                </div>
                <span className="w-9 shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">{Math.round(share)}%</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
