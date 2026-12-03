import Link from "next/link";
import { CircleCheck, Plus, TriangleAlert } from "lucide-react";
import { cva } from "class-variance-authority";
import { billUrgency, daysLeftLabel, type CardBill } from "@/lib/card-bills";
import { endingOf, formatShortDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { BankMark } from "@/components/cards/bank-mark";
import { Amount } from "@/components/money/amount";

type BillCardProps = {
  bill: CardBill;
  show: boolean;
  onMarkPaid: (bill: CardBill) => void;
  onAddBill: (bill: CardBill) => void;
};

const surface = cva("relative rounded-xl border bg-card p-4 shadow-card", {
  variants: {
    urgency: {
      normal: "",
      warning: "border-warning/40",
      overdue: "border-destructive/40",
    },
  },
});

const pill = cva("flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums", {
  variants: {
    urgency: {
      normal: "bg-muted text-foreground",
      warning: "bg-warning/15 text-warning",
      overdue: "bg-destructive/10 text-destructive",
    },
  },
});

export function BillCard({ bill, show, onMarkPaid, onAddBill }: BillCardProps) {
  const { card, dueDate, statement } = bill;
  const urgency = billUrgency(bill);

  return (
    <li className={surface({ urgency })}>
      <div className="flex items-center gap-3">
        <BankMark bank={card.bank} />
        <div className="min-w-0 flex-1">
          <Link
            href={`/credit-cards?id=${card.id}`}
            className="block truncate text-sm font-semibold after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
          >
            {card.nickname}
          </Link>
          <p className="font-mono text-xs text-muted-foreground tabular-nums">{endingOf(card.number, "••")}</p>
        </div>
        <span className={pill({ urgency })}>
          {urgency !== "normal" && <TriangleAlert className="size-3.5" aria-hidden />}
          {daysLeftLabel(bill)}
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          {statement ? (
            <Amount value={bill.amount} show={show} className="block text-lg font-semibold tracking-tight" />
          ) : (
            <p className="text-sm text-muted-foreground">No amount yet</p>
          )}
          <p className="text-xs text-muted-foreground">
            {bill.carried ? (
              <span className="text-destructive">Previous bill not paid</span>
            ) : dueDate ? (
              `${card.autopay ? "Autopay" : "Due"} ${formatShortDate(dueDate)}`
            ) : (
              "Due date not added"
            )}
          </p>
        </div>
        {statement ? (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onMarkPaid(bill)}
            aria-label={`Mark ${card.nickname} as paid`}
            className="relative z-10 h-11 px-3 md:h-8"
          >
            <CircleCheck aria-hidden />
            Mark paid
          </Button>
        ) : (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onAddBill(bill)}
            aria-label={`Add bill for ${card.nickname}`}
            className="relative z-10 h-11 px-3 md:h-8"
          >
            <Plus aria-hidden />
            Add bill
          </Button>
        )}
      </div>
    </li>
  );
}
