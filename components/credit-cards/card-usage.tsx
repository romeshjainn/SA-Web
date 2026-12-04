"use client";

import { useState } from "react";
import { Check, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { cardEntry } from "@/lib/money";
import { CREDIT_LIMIT_MAX, amount, availableOf, utilizationOf, utilizationTone } from "@/lib/credit-cards";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Amount } from "@/components/money/amount";
import { BalanceInput } from "@/components/money/balance-input";
import { useUpdateBalance } from "@/components/money/use-update-balance";

type CardUsageProps = { card: CreditCard; show: boolean };

const toneBar = { low: "*:bg-primary", medium: "*:bg-warning", high: "*:bg-destructive" };
const toneText = { low: "text-foreground", medium: "text-warning", high: "text-destructive" };

export function CardUsage({ card, show }: CardUsageProps) {
  const { updateBalance } = useUpdateBalance();
  const [editing, setEditing] = useState(false);
  const entry = cardEntry(card);
  const hasLimit = card.creditLimit > 0;
  const used = utilizationOf(card);
  const percent = Math.min(100, Math.max(0, used));
  const tone = utilizationTone(percent);

  return (
    <section aria-label={`${card.nickname} usage`} className="space-y-2 px-1 pb-2">
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-xs text-muted-foreground">Owed on {card.nickname}</p>
          {hasLimit && (
            <p className={cn("shrink-0 text-xs font-medium", toneText[tone])}>
              <span className="font-mono tabular-nums">{Math.round(used)}%</span> used
            </p>
          )}
        </div>
        {editing ? (
          <div className="mt-1 flex items-start gap-2">
            <BalanceInput
              id={`balance-${entry.id}`}
              label={`${card.nickname} amount owed`}
              value={entry.amount}
              max={CREDIT_LIMIT_MAX}
              show
              autoFocus
              onCommit={(value) => updateBalance(entry, value)}
              onClose={() => setEditing(false)}
              className="max-w-56 flex-1"
            />
            <Button variant="outline" size="icon" className="size-11 shrink-0 md:size-9" aria-label="Save amount owed">
              <Check aria-hidden />
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="group -mx-1.5 flex min-h-11 max-w-full flex-wrap items-center gap-x-1.5 rounded-lg px-1.5 text-left outline-none transition-colors duration-150 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:min-h-10"
          >
            <span className="sr-only">Update</span>
            <Amount value={card.outstanding} show={show} className="text-xl font-semibold tracking-tight whitespace-nowrap" />
            {hasLimit && (
              <span className="text-sm whitespace-nowrap text-muted-foreground">
                of <span className="font-mono tabular-nums">{amount(card.creditLimit, show)}</span>
              </span>
            )}
            <Pencil className="size-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden />
          </button>
        )}
      </div>

      {hasLimit && (
        <Progress
          value={percent}
          aria-label={`${card.nickname} credit used`}
          getValueLabel={() => `${Math.round(used)}% used`}
          className={cn(
            "h-1.5 *:rounded-full *:duration-250 *:ease-out-quart motion-reduce:*:transition-none",
            toneBar[tone]
          )}
        />
      )}

      <p className="flex flex-wrap justify-between gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
        {hasLimit && (
          <span>
            <span className="font-mono tabular-nums">{amount(availableOf(card), show)}</span> available of{" "}
            <span className="font-mono tabular-nums">{amount(card.creditLimit, show)}</span>
          </span>
        )}
        <span>{entry.updatedOn ? `Updated ${formatDateTime(entry.updatedOn)}` : "Tap the amount to update it"}</span>
      </p>
    </section>
  );
}
