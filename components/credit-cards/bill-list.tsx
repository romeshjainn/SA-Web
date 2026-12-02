"use client";

import { useId, useState } from "react";
import { CircleCheck } from "lucide-react";
import type { CreditCard } from "@/lib/types";
import { getBills, isOpenBill, summarizeBills, type CardBill } from "@/lib/card-bills";
import { plural } from "@/lib/format";
import { useToday } from "@/lib/use-today";
import { Button } from "@/components/ui/button";
import { BillRow } from "@/components/credit-cards/bill-row";
import { Amount } from "@/components/money/amount";

type BillListProps = {
  cards: CreditCard[];
  show: boolean;
  limit?: number;
  openOnly?: boolean;
  onOpen?: (card: CreditCard) => void;
  onMarkPaid: (bill: CardBill) => void;
  onAddBill: (bill: CardBill) => void;
  children?: React.ReactNode;
};

export function BillList({ cards, show, limit = Number.MAX_SAFE_INTEGER, openOnly = false, onOpen, onMarkPaid, onAddBill, children }: BillListProps) {
  const id = useId();
  const today = useToday();
  const [expanded, setExpanded] = useState(false);

  if (cards.length === 0) return null;

  const all = getBills(cards, today);
  const bills = openOnly ? all.filter(isOpenBill) : all;

  if (bills.length === 0) {
    return (
      <section aria-label="Credit card bills" className="overflow-hidden rounded-xl border bg-card shadow-card">
        <p className="flex min-h-14 items-center gap-2.5 px-4 py-3 text-sm md:px-5">
          <CircleCheck className="size-5 shrink-0 text-success" aria-hidden />
          No card bills to pay
        </p>
        {children}
      </section>
    );
  }

  const { due, overdue, dueSoon, missingAmount } = summarizeBills(bills);
  const visible = expanded ? bills : bills.slice(0, limit);
  const pending = [
    overdue > 0 && { text: `${overdue} overdue`, tone: "text-destructive" },
    dueSoon > 0 && { text: `${dueSoon} due soon`, tone: "text-urgent" },
    missingAmount > 0 && { text: `${plural(missingAmount, "bill")} without an amount`, tone: undefined },
  ].filter((part) => part !== false);
  const settled = due === 0 && pending.length === 0;

  return (
    <section aria-labelledby={`${id}-title`} className="overflow-hidden rounded-xl border bg-card shadow-card">
      <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2 md:px-5 md:pt-5">
        <div className="min-w-0">
          <h2 id={`${id}-title`} className="text-base font-semibold tracking-tight">
            Credit card bills
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {pending.length > 0
              ? pending.map(({ text, tone }, index) => (
                  <span key={text}>
                    {index > 0 && " · "}
                    <span className={tone}>{text}</span>
                  </span>
                ))
              : settled
                ? "Nothing to pay right now"
                : "Nothing due in the next 14 days"}
          </p>
        </div>
        {due > 0 && (
          <p className="shrink-0 text-right">
            <Amount value={due} show={show} className="block text-lg font-semibold tracking-tight" />
            <span className="block text-xs text-muted-foreground">bills to pay</span>
          </p>
        )}
      </div>
      <ul id={`${id}-list`} className="list-in divide-y">
        {visible.map((bill) => (
          <BillRow key={bill.key} bill={bill} show={show} onOpen={onOpen} onMarkPaid={onMarkPaid} onAddBill={onAddBill} />
        ))}
      </ul>
      {bills.length > limit && (
        <div className="border-t px-2 py-2 md:px-3">
          <Button
            variant="ghost"
            aria-expanded={expanded}
            aria-controls={`${id}-list`}
            onClick={() => setExpanded((value) => !value)}
            className="h-11 w-full text-sm text-muted-foreground hover:text-foreground md:h-9"
          >
            {expanded ? "Show fewer" : `Show all ${bills.length}`}
          </Button>
        </div>
      )}
      {children}
    </section>
  );
}
