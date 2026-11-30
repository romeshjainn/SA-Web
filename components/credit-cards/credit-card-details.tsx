"use client";

import Link from "next/link";
import { CircleCheck, CreditCard as CardIcon, Gift, ListPlus, ReceiptText, Repeat, StickyNote } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BankAccount, CreditCard } from "@/lib/types";
import { formatShortDate, lastFour } from "@/lib/format";
import { creditCardFace, formatCardNumber, getCardExpiry, networkLabels } from "@/lib/cards";
import { accountLabel } from "@/lib/selectors";
import {
  amount,
  annualFeeLabel,
  availableOf,
  canMarkPaid,
  getPaymentStatus,
  nextDateForDay,
  ordinal,
  paymentToneClass,
  utilizationOf,
} from "@/lib/credit-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BankMark } from "@/components/cards/bank-mark";
import { CardActions } from "@/components/cards/card-actions";
import { CvvValue } from "@/components/cards/cvv-value";
import { CopyField } from "@/components/common/copy-field";
import { DetailAccordion, DetailAccordionSection } from "@/components/common/detail-accordion";
import { STRIP_PANEL_ID, stripTabId } from "@/components/common/selectable-strip";
import { RelatedItemsSection } from "@/components/relations/related-items-section";
import { SecretField } from "@/components/credit-cards/secret-field";
import { UtilizationMeter } from "@/components/credit-cards/utilization-meter";

type CreditCardDetailsProps = {
  card: CreditCard;
  autopayAccount?: BankAccount;
  showAmounts: boolean;
  revealed: boolean;
  onRevealedChange: (revealed: boolean) => void;
  onEdit: () => void;
  onMarkPaid: () => void;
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
  onDelete,
}: CreditCardDetailsProps) {
  const face = creditCardFace(card);
  const expiry = getCardExpiry(card.expiry);
  const status = getPaymentStatus(card);
  const used = utilizationOf(card);
  const digits = card.number.replace(/\D/g, "");

  return (
    <div
      id={STRIP_PANEL_ID}
      role="tabpanel"
      aria-labelledby={stripTabId(card.id)}
      className="space-y-3 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200"
    >
      <section aria-label={`${card.nickname} overview`} className="rounded-xl border bg-card shadow-card">
        <div className="flex flex-col gap-3 p-4 md:p-5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <BankMark bank={card.bank} />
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
                {[face.bankName, card.tier, networkLabels[card.network]].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <CardActions face={face} name={card.nickname} onEdit={onEdit} onDelete={onDelete} className="lg:shrink-0" />
        </div>

        <div className="grid border-t lg:grid-cols-2 lg:divide-x">
          <div className="space-y-4 p-4 md:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Outstanding</p>
                <p
                  key={String(showAmounts)}
                  className="mt-0.5 truncate font-mono text-metric tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
                >
                  {amount(card.outstanding, showAmounts)}
                </p>
                <p className={cn("mt-0.5 flex items-center gap-1 text-xs", paymentToneClass[status.tone])}>
                  {status.tone === "autopay" && <Repeat className="size-3.5" aria-hidden />}
                  {status.tone === "paid" ? status.label : `${status.label} · ${formatShortDate(status.dueDate)}`}
                </p>
              </div>
              {canMarkPaid(card, status) && (
                <Button variant="outline" className="h-11 shrink-0 px-3 md:h-8" onClick={onMarkPaid}>
                  <CircleCheck aria-hidden />
                  Mark paid
                </Button>
              )}
            </div>

            <div className="space-y-1.5">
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
          </div>

          <dl className="divide-y border-t px-4 py-2 md:px-5 lg:border-t-0">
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
                value={`${ordinal(card.statementDay)} · next ${formatShortDate(nextDateForDay(card.statementDay))}`}
                copyable={false}
              />
              <CopyField
                label="Payment due"
                value={`${ordinal(card.dueDay)} · ${formatShortDate(status.dueDate)}`}
                copyable={false}
              />
            </div>
            <CopyField label="Minimum due" value={amount(card.minimumDue, showAmounts)} copyable={false} />
            <div className="grid grid-cols-2 gap-x-4">
              <CopyField label="Credit limit" value={amount(card.creditLimit, showAmounts)} copyable={false} />
              <CopyField label="Available" value={amount(availableOf(card), showAmounts)} copyable={false} />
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
              <CopyField label="Network" value={networkLabels[card.network]} copyable={false} />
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
