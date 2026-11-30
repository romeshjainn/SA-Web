import { CalendarCheck, CircleCheck, Repeat } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CreditCard } from "@/lib/types";
import { lastFour } from "@/lib/format";
import { amount, canMarkPaid, getPaymentStatus, monthDay, paymentToneClass } from "@/lib/credit-cards";
import { Button } from "@/components/ui/button";

type UpcomingPaymentsProps = {
  cards: CreditCard[];
  showAmounts: boolean;
  onOpen: (card: CreditCard) => void;
  onMarkPaid: (card: CreditCard) => void;
};

export function UpcomingPayments({ cards, showAmounts, onOpen, onMarkPaid }: UpcomingPaymentsProps) {
  const withStatus = cards.map((card) => ({ card, status: getPaymentStatus(card) }));
  const due = withStatus.filter(({ status }) => status.tone !== "paid").sort((a, b) => a.status.daysLeft - b.status.daysLeft);
  const paid = withStatus.filter(({ status }) => status.tone === "paid");
  const paidText = `${paid.map(({ card }) => card.nickname).join(", ")} ${paid.length === 1 ? "is" : "are"} paid for this cycle`;

  return (
    <section aria-labelledby="upcoming-payments" className="flex flex-col rounded-xl border bg-card shadow-card">
      <div className="flex items-baseline justify-between gap-3 px-4 pt-4 md:px-5">
        <h2 id="upcoming-payments" className="text-base font-semibold tracking-tight">
          Upcoming payments
        </h2>
        <p className="text-xs text-muted-foreground">By due date</p>
      </div>

      {due.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-4 py-8 text-center">
          <span className="flex size-10 items-center justify-center rounded-lg bg-success/10 text-success">
            <CalendarCheck className="size-5" aria-hidden />
          </span>
          <p className="text-sm font-medium">All paid up</p>
          <p className="text-xs text-muted-foreground">Nothing is due this cycle.</p>
        </div>
      ) : (
        <ul className="mt-2 divide-y px-4 md:px-5">
          {due.map(({ card, status }) => {
            const date = monthDay(status.dueDate);
            return (
              <li key={card.id} className="relative flex items-center gap-3 py-3">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-11 shrink-0 flex-col items-center justify-center rounded-lg border bg-subtle leading-none",
                    status.tone === "urgent" && "border-warning/30 bg-warning/10 text-warning",
                    status.tone === "overdue" && "border-destructive/30 bg-destructive/10 text-destructive"
                  )}
                >
                  <span className="text-xs font-medium opacity-80">{date.month}</span>
                  <span className="mt-0.5 font-mono text-base font-semibold tabular-nums">{date.day}</span>
                </span>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => onOpen(card)}
                    className="block max-w-full truncate rounded-sm text-left text-sm font-medium after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-ring/50"
                  >
                    {card.nickname}
                    <span className="font-mono text-muted-foreground tabular-nums"> ••{lastFour(card.number)}</span>
                  </button>
                  <p className={cn("mt-0.5 flex items-center gap-1 text-xs whitespace-nowrap", paymentToneClass[status.tone])}>
                    {status.tone === "autopay" && <Repeat className="size-3.5 shrink-0" aria-hidden />}
                    <span className="truncate">{status.label}</span>
                    <span className="hidden truncate text-muted-foreground sm:inline">· min {amount(card.minimumDue, showAmounts)}</span>
                  </p>
                </div>

                <div className="shrink-0 text-right">
                  <p
                    key={String(showAmounts)}
                    className="font-mono text-sm font-medium tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
                  >
                    {amount(card.outstanding, showAmounts)}
                  </p>
                  {canMarkPaid(card, status) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onMarkPaid(card)}
                      aria-label={`Mark ${card.nickname} as paid`}
                      className="relative z-10 -mr-2 h-10 px-2 text-xs text-muted-foreground hover:text-foreground md:h-7"
                    >
                      <CircleCheck aria-hidden />
                      Mark paid
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {paid.length > 0 && (
        <p
          title={paidText}
          className="mt-auto flex items-center gap-1.5 rounded-b-xl border-t bg-subtle px-4 py-3 text-xs text-muted-foreground md:px-5"
        >
          <CircleCheck className="size-3.5 shrink-0 text-success" aria-hidden />
          <span className="truncate">{paidText}</span>
        </p>
      )}
    </section>
  );
}
