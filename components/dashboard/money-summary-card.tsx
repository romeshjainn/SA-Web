"use client";

import Link from "next/link";
import { Eye, EyeOff, Zap } from "lucide-react";
import { getMoneySummary } from "@/lib/money";
import { useVault } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { Amount } from "@/components/money/amount";

type MoneySummaryCardProps = { show: boolean; onToggle: () => void };

export function MoneySummaryCard({ show, onToggle }: MoneySummaryCardProps) {
  const { total, net, count, hasCards } = getMoneySummary(useVault());

  if (count === 0) return null;

  return (
    <section aria-label="Your money" className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-4 shadow-card md:p-5">
      <Link
        href="/money"
        className="min-w-0 flex-1 basis-40 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card"
      >
        <span className="block text-xs font-medium text-muted-foreground">Total money you own</span>
        <Amount value={total} show={show} className="mt-0.5 block text-xl font-semibold tracking-tight wrap-anywhere" />
        {hasCards && (
          <span className="mt-0.5 block text-xs text-muted-foreground">
            <Amount value={net} show={show} /> after credit cards
          </span>
        )}
      </Link>
      <div className="flex shrink-0 gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="size-11 text-muted-foreground md:size-9"
          aria-label="Show money"
          aria-pressed={show}
          onClick={onToggle}
        >
          {show ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
        </Button>
        <Button className="h-11 px-4 md:h-9" asChild>
          <Link href="/money/update">
            <Zap aria-hidden />
            Quick update
          </Link>
        </Button>
      </div>
    </section>
  );
}
