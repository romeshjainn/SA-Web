"use client";

import { useId, useState } from "react";
import { CircleCheck, Eye, EyeOff } from "lucide-react";
import type { CardBill } from "@/lib/card-bills";
import { Button } from "@/components/ui/button";
import { BillCard } from "@/components/credit-cards/bill-card";

type BillListProps = {
  bills: CardBill[];
  show: boolean;
  onToggleShow: () => void;
  limit: number;
  onMarkPaid: (bill: CardBill) => void;
  onAddBill: (bill: CardBill) => void;
  children?: React.ReactNode;
};

export function BillList({ bills, show, onToggleShow, limit, onMarkPaid, onAddBill, children }: BillListProps) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? bills : bills.slice(0, limit);

  return (
    <section aria-labelledby={`${id}-title`} className="space-y-2.5">
      <div className="flex min-h-11 items-center justify-between gap-3 md:min-h-9">
        <h2 id={`${id}-title`} className="text-base font-semibold tracking-tight">
          Credit card bills
        </h2>
        {bills.some((bill) => bill.statement) && (
          <Button
            variant="ghost"
            size="icon"
            className="size-11 text-muted-foreground md:size-9"
            aria-label="Show amounts"
            aria-pressed={show}
            onClick={onToggleShow}
          >
            {show ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
          </Button>
        )}
      </div>
      {bills.length === 0 ? (
        <p className="flex min-h-14 items-center gap-2.5 rounded-xl border bg-card px-4 py-3 text-sm shadow-card">
          <CircleCheck className="size-5 shrink-0 text-success" aria-hidden />
          No card bills to pay
        </p>
      ) : (
        <ul id={`${id}-list`} className="list-in grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {visible.map((bill) => (
            <BillCard key={bill.key} bill={bill} show={show} onMarkPaid={onMarkPaid} onAddBill={onAddBill} />
          ))}
        </ul>
      )}
      {bills.length > limit && (
        <Button
          variant="ghost"
          aria-expanded={expanded}
          aria-controls={`${id}-list`}
          onClick={() => setExpanded((value) => !value)}
          className="h-11 w-full text-sm text-muted-foreground hover:text-foreground md:h-9"
        >
          {expanded ? "Show fewer" : `Show all ${bills.length}`}
        </Button>
      )}
      {children}
    </section>
  );
}
