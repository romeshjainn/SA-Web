import Link from "next/link";
import { AlertCircle, CalendarPlus, CircleCheck, Clock, Plus, ReceiptText, Repeat, type LucideIcon } from "lucide-react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { billToneClass, isOpenBill, type BillTone, type CardBill } from "@/lib/card-bills";
import { monthDay } from "@/lib/credit-cards";
import { endingOf, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Amount } from "@/components/money/amount";

type BillRowProps = {
  bill: CardBill;
  show: boolean;
  onOpen?: (card: CreditCard) => void;
  onMarkPaid: (bill: CardBill) => void;
  onAddBill: (bill: CardBill) => void;
};

const toneIcon: Record<BillTone, LucideIcon> = {
  overdue: AlertCircle,
  urgent: Clock,
  soon: Clock,
  generated: ReceiptText,
  upcoming: Clock,
  autopay: Repeat,
  paid: CircleCheck,
  idle: CalendarPlus,
};

const tile = cva("flex size-11 shrink-0 flex-col items-center justify-center rounded-lg border bg-subtle leading-none", {
  variants: {
    tone: {
      overdue: "border-destructive/30 bg-destructive/10 text-destructive",
      urgent: "border-urgent/30 bg-urgent/10 text-urgent",
      soon: "border-warning/30 bg-warning/10 text-warning",
      generated: "",
      upcoming: "",
      autopay: "",
      paid: "border-transparent bg-success/10 text-success",
      idle: "border-transparent bg-muted text-muted-foreground",
    } satisfies Record<BillTone, string>,
  },
});

const titleClass =
  "block max-w-full truncate rounded-sm text-left text-sm font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring/50";

export function BillRow({ bill, show, onOpen, onMarkPaid, onAddBill }: BillRowProps) {
  const { card, tone, dueDate } = bill;
  const Icon = toneIcon[tone];
  const date = dueDate ? monthDay(dueDate) : undefined;
  const open = isOpenBill(bill);
  const recorded = open && bill.statement !== undefined;
  const missing = tone === "idle" || (open && !recorded);
  const title = (
    <>
      {card.nickname}
      <span className="font-mono text-muted-foreground tabular-nums">{endingOf(card.number, " ••")}</span>
    </>
  );

  return (
    <li className="relative flex items-center gap-3 px-4 py-3 md:px-5">
      <span aria-hidden title={dueDate && formatDate(dueDate)} className={tile({ tone })}>
        {date ? (
          <>
            <span className="font-mono text-xs font-semibold tracking-tight tabular-nums">{date.dayMonth}</span>
            <span className="mt-1 font-mono text-xs tabular-nums opacity-80">{date.year}</span>
          </>
        ) : (
          <Icon className="size-5" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        {onOpen ? (
          <button type="button" onClick={() => onOpen(card)} className={titleClass}>
            {title}
          </button>
        ) : (
          <Link href={`/credit-cards?id=${card.id}`} className={titleClass}>
            {title}
          </Link>
        )}
        <p className={cn("mt-0.5 flex items-center gap-1 text-xs font-medium", billToneClass[tone])}>
          {date && <Icon className="size-3.5 shrink-0" aria-hidden />}
          <span className="truncate">
            {bill.label}
            {dueDate && <span className="sr-only">, due date {formatDate(dueDate)}</span>}
          </span>
        </p>
        {(bill.carried || bill.detail) && (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {bill.carried ? <span className="text-destructive">Previous bill not paid</span> : bill.detail}
          </p>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-end text-right">
        {recorded && <Amount value={bill.amount} show={show} className="text-sm font-semibold" />}
        {tone === "paid" && bill.amount !== undefined && bill.amount > 0 && (
          <Amount value={bill.amount} show={show} className="text-sm text-muted-foreground" />
        )}
        {recorded && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onMarkPaid(bill)}
            aria-label={`Mark ${card.nickname} as paid`}
            className="relative z-10 -mr-2 -mb-1 h-11 px-2 text-xs text-muted-foreground hover:text-foreground md:h-7"
          >
            <CircleCheck aria-hidden />
            Mark paid
          </Button>
        )}
        {missing && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => onAddBill(bill)}
            aria-label={`Add bill for ${card.nickname}`}
            className="relative z-10 h-11 px-3 text-xs md:h-8"
          >
            <Plus aria-hidden />
            Add bill
          </Button>
        )}
      </div>
    </li>
  );
}
