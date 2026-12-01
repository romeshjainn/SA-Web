"use client";

import Link from "next/link";
import { CircleCheck, CreditCard as CardIcon, Gift, History, ListPlus, Pencil, Plus, ReceiptText, Repeat, StickyNote } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BankAccount, CardStatement, CreditCard } from "@/lib/types";
import { formatDate, formatShortDate, lastFour } from "@/lib/format";
import { bankFace, bankInitials } from "@/lib/banks";
import { billToneClass, getCardBills, isOpenBill, statementsOf } from "@/lib/card-bills";
import { useToday } from "@/lib/use-today";
import { creditCardFace, formatCardNumber, getCardExpiry, networkLabels } from "@/lib/cards";
import { cardEntry } from "@/lib/money";
import { accountLabel } from "@/lib/selectors";
import {
  amount,
  annualFeeLabel,
  availableOf,
  nextDateForDay,
  ordinal,
  utilizationOf,
} from "@/lib/credit-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardActions } from "@/components/cards/card-actions";
import { CvvValue } from "@/components/cards/cvv-value";
import { CopyField } from "@/components/common/copy-field";
import { DetailAccordion, DetailAccordionSection } from "@/components/common/detail-accordion";
import { STRIP_PANEL_ID, stripTabId } from "@/components/common/selectable-strip";
import { RelatedItemsSection } from "@/components/relations/related-items-section";
import { SecretField } from "@/components/credit-cards/secret-field";
import { UtilizationMeter } from "@/components/credit-cards/utilization-meter";
import { BalanceHistory } from "@/components/money/balance-history";
import { EditableBalance } from "@/components/money/editable-balance";

type CreditCardDetailsProps = {
  card: CreditCard;
  autopayAccount?: BankAccount;
  showAmounts: boolean;
  revealed: boolean;
  onRevealedChange: (revealed: boolean) => void;
  onEdit: () => void;
  onMarkPaid: (statement?: CardStatement) => void;
  onEditBill: (statement?: CardStatement) => void;
  onDelete: () => void;
};

export function CreditCardDetails({
  card,
  autopayAccount,
  showAmounts,
  revealed,
  onRevealedChange,
  onEdit,
  onMarkPaid,
  onEditBill,
  onDelete,
}: CreditCardDetailsProps) {
  const face = creditCardFace(card);
  const expiry = getCardExpiry(card.expiry);
  const bills = getCardBills(card, useToday());
  const currentDue = bills.find((bill) => bill.dueDate)?.dueDate;
  const statements = statementsOf(card);
  const used = utilizationOf(card);
  const hasLimit = card.creditLimit > 0;
  const history = card.balanceHistory ?? [];
  const digits = card.number.replace(/\D/g, "");

  return (
    <div
      id={STRIP_PANEL_ID}
      role="tabpanel"
      aria-labelledby={stripTabId(card.id)}
      className="space-y-3 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200"
    >
      <section aria-label={`${card.nickname} overview`} className="rounded-xl border bg-card shadow-card">
        <div className="space-y-4 p-4 md:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden
              className={cn(
                "flex size-12 shrink-0 items-center justify-center rounded-xl text-lg font-semibold tracking-tight text-face-foreground select-none",
                bankFace(face.bank, face.bankName)
              )}
            >
              {bankInitials(face.bank, face.bankName)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-semibold tracking-tight">{card.nickname}</h2>
                {expiry && expiry.tone !== "valid" && (
                  <Badge
                    variant="outline"
                    className={cn(
                      "shrink-0",
                      expiry.tone === "soon" ? "border-warning/30 text-warning" : "border-destructive/30 text-destructive"
                    )}
                  >
                    {expiry.label}
                  </Badge>
                )}
              </div>
              <p className="truncate text-sm text-muted-foreground">
                {[face.bankName, card.tier, card.network && networkLabels[card.network]].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between lg:justify-start lg:gap-6">
              <div className="min-w-0 sm:flex-1 lg:w-72 lg:flex-none">
                <EditableBalance entry={cardEntry(card)} label="Outstanding" show={showAmounts} />
              </div>
              {bills[0].tone === "idle" && card.outstanding > 0 && (
                <Button variant="outline" className="h-11 shrink-0 px-3 md:h-9" onClick={() => onMarkPaid()}>
                  <CircleCheck aria-hidden />
                  Mark paid
                </Button>
              )}
            </div>
            <CardActions face={face} name={card.nickname} onEdit={onEdit} onDelete={onDelete} className="lg:shrink-0" />
          </div>
        </div>

        <ul aria-label="Bills" className="divide-y border-t">
          {bills.map((bill) => {
            const open = isOpenBill(bill);
            const { statement } = bill;
            return (
              <li key={bill.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-4 md:px-5">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="text-xs text-muted-foreground">{open ? "Bill to pay" : "Bill"}</p>
                  {open && (
                    <p className="mt-0.5 font-mono text-lg font-semibold tracking-tight tabular-nums">
                      {bill.amount === undefined ? <span className="font-sans text-sm font-medium">Amount not added</span> : amount(bill.amount, showAmounts)}
                    </p>
                  )}
                  <p className={cn("mt-0.5 flex items-center gap-1 text-xs font-medium", billToneClass[bill.tone])}>
                    {bill.tone === "autopay" && <Repeat className="size-3.5" aria-hidden />}
                    {bill.tone === "paid" && <CircleCheck className="size-3.5" aria-hidden />}
                    {bill.dueDate ? `${bill.label} · ${formatShortDate(bill.dueDate)}` : bill.label}
                  </p>
                  {bill.detail && <p className="mt-0.5 text-xs text-muted-foreground">{bill.detail}</p>}
                  {bill.carried && <p className="mt-0.5 text-xs text-destructive">{formatShortDate(bill.carried.statementDate)} bill not paid</p>}
                </div>
                <div className="flex gap-2">
                  {open && statement && (
                    <Button className="h-11 px-3 md:h-9" onClick={() => onMarkPaid(statement)}>
                      <CircleCheck aria-hidden />
                      Mark paid
                    </Button>
                  )}
                  {statement ? (
                    <Button variant="outline" className="h-11 px-3 md:h-9" onClick={() => onEditBill(statement)}>
                      <Pencil aria-hidden />
                      Edit bill
                    </Button>
                  ) : (
                    <Button variant="outline" className="h-11 px-3 md:h-9" onClick={() => onEditBill()}>
                      <Plus aria-hidden />
                      Add bill
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <div className={cn("grid border-t", hasLimit && "lg:grid-cols-2 lg:divide-x")}>
          {hasLimit && (
            <div className="space-y-1.5 p-4 md:p-5">
              <div className="flex justify-between gap-3 text-xs">
                <span className="text-muted-foreground">Credit used</span>
                <span className="font-mono font-medium tabular-nums">{Math.round(used)}%</span>
              </div>
              <UtilizationMeter value={used} label={`${card.nickname} credit used`} />
              <p className="truncate text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">{amount(availableOf(card), showAmounts)}</span> available of{" "}
                <span className="font-mono tabular-nums">{amount(card.creditLimit, showAmounts)}</span>
              </p>
            </div>
          )}

          <dl className={cn("divide-y px-4 py-2 md:px-5", hasLimit && "border-t lg:border-t-0")}>
            <SecretField
              label="Card number"
              value={digits}
              display={formatCardNumber(digits)}
              masked={`•••• •••• •••• ${lastFour(card.number)}`}
              revealed={revealed}
              onRevealedChange={onRevealedChange}
            />
            <CopyField label="Expiry" value={card.expiry} mono />
          </dl>
        </div>
      </section>

      <RelatedItemsSection
        hideImplicit={["bankAccounts"]}
        item={{ collection: "creditCards", id: card.id }}
        title="Related items"
        className="rounded-xl border bg-card p-4 shadow-card md:p-5"
      />

      <DetailAccordion>
        <DetailAccordionSection value="billing" title="Billing" icon={ReceiptText} meta={card.autopay ? "Autopay on" : undefined}>
          <dl className="divide-y">
            <div className="grid grid-cols-2 gap-x-4">
              <CopyField
                label="Statement date"
                value={card.statementDay === undefined ? undefined : `${ordinal(card.statementDay)} · next ${formatShortDate(nextDateForDay(card.statementDay))}`}
                copyable={false}
              />
              <CopyField
                label="Payment due"
                value={card.dueDay === undefined ? undefined : `${ordinal(card.dueDay)} · ${formatShortDate(currentDue ?? nextDateForDay(card.dueDay))}`}
                copyable={false}
              />
            </div>
            <CopyField label="Minimum due" value={amount(card.minimumDue, showAmounts)} copyable={false} />
            <div className="grid grid-cols-2 gap-x-4">
              <CopyField label="Credit limit" value={hasLimit ? amount(card.creditLimit, showAmounts) : undefined} copyable={false} />
              <CopyField label="Available" value={hasLimit ? amount(availableOf(card), showAmounts) : undefined} copyable={false} />
            </div>
            <div className="flex min-h-12 flex-col justify-center py-2">
              <dt className="text-xs text-muted-foreground">Autopay</dt>
              <dd className="mt-0.5 truncate text-sm font-medium">
                {!card.autopay ? (
                  "Off"
                ) : autopayAccount ? (
                  <>
                    From{" "}
                    <Link
                      href={`/bank-accounts?id=${autopayAccount.id}`}
                      className="rounded-sm text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {accountLabel(autopayAccount)}
                    </Link>
                  </>
                ) : (
                  "On · account not set"
                )}
              </dd>
            </div>
          </dl>
        </DetailAccordionSection>

        {statements.length > 0 && (
          <DetailAccordionSection value="bills" title="Bill history" icon={ReceiptText} meta={statements.length}>
            <ul className="divide-y">
              {statements.map((statement) => (
                <li key={statement.id}>
                  <button
                    type="button"
                    onClick={() => onEditBill(statement)}
                    className="flex min-h-12 w-full items-center justify-between gap-3 rounded-sm py-2 text-left outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="sr-only">Edit bill</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{formatDate(statement.statementDate)}</span>
                      <span className={cn("block text-xs", statement.paidOn ? "text-success" : "text-muted-foreground")}>
                        {statement.paidOn
                          ? `Paid ${formatShortDate(statement.paidOn)}`
                          : statement.amount > 0
                            ? `Not paid · due ${formatShortDate(statement.dueDate)}`
                            : "Nothing to pay"}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-sm tabular-nums">{amount(statement.amount, showAmounts)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </DetailAccordionSection>
        )}

        {history.length > 0 && (
          <DetailAccordionSection value="history" title="Previous updates" icon={History} meta={history.length}>
            <BalanceHistory history={history} show={showAmounts} />
          </DetailAccordionSection>
        )}

        <DetailAccordionSection value="benefits" title="Benefits" icon={Gift}>
          <dl className="grid grid-cols-2 gap-x-4">
            <CopyField label="Rewards" value={card.rewards} copyable={false} />
            <CopyField label="Annual fee" value={annualFeeLabel(card.annualFee)} copyable={false} />
          </dl>
        </DetailAccordionSection>

        <DetailAccordionSection value="card" title="Card details" icon={CardIcon}>
          <dl className="divide-y">
            <CopyField label="Cardholder name" value={card.holder} />
            <div className="flex min-h-12 flex-col justify-center py-2">
              <dt className="text-xs text-muted-foreground">CVV</dt>
              <dd className="mt-0.5">
                <CvvValue value={card.cvv} />
              </dd>
            </div>
            <div className="grid grid-cols-3 gap-x-4">
              <CopyField label="Network" value={card.network && networkLabels[card.network]} copyable={false} />
              <CopyField label="Variant" value={card.tier} copyable={false} />
              <CopyField label="Contactless" value={card.contactless ? "Yes" : "No"} copyable={false} />
            </div>
          </dl>
        </DetailAccordionSection>

        {card.customFields.length > 0 && (
          <DetailAccordionSection value="custom" title="Custom fields" icon={ListPlus} meta={card.customFields.length}>
            <dl className="divide-y">
              {card.customFields.map((field) => (
                <CopyField key={field.id} label={field.label} value={field.value} />
              ))}
            </dl>
          </DetailAccordionSection>
        )}

        {card.notes && (
          <DetailAccordionSection value="notes" title="Notes" icon={StickyNote}>
            <p className="text-sm whitespace-pre-line text-muted-foreground">{card.notes}</p>
          </DetailAccordionSection>
        )}
      </DetailAccordion>
    </div>
  );
}
