"use client";

import Link from "next/link";
import { Building2, ChevronRight, ClipboardCopy, ListPlus, Plus, Lock, MoreHorizontal, Pencil, Share2, Star, Trash2, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BankAccount, Contact, CreditCard, DebitCard } from "@/lib/types";
import { banks, bankNameOf } from "@/lib/banks";
import { MASKED_AMOUNT, formatDate, formatDateTime, formatInr, lastFour, plural } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BankMark } from "@/components/cards/bank-mark";
import { CopyField } from "@/components/common/copy-field";
import { MaskedValue } from "@/components/common/masked-value";
import { DetailAccordion, DetailAccordionSection } from "@/components/common/detail-accordion";
import { STRIP_PANEL_ID, stripTabId } from "@/components/common/selectable-strip";
import { RelatedItemsSection } from "@/components/relations/related-items-section";

type BankAccountDetailsProps = {
  account: BankAccount;
  debitCards: DebitCard[];
  autopayCards: CreditCard[];
  mobile?: Contact;
  email?: Contact;
  showBalance: boolean;
  onEdit: () => void;
  onCopy: () => void;
  onShare: () => void;
  onMakePrimary: () => void;
  onDelete: () => void;
};

type LinkedCardRowProps = { href: string; face: string; title: string; meta: string };

function LinkedCardRow({ href, face, title, meta }: LinkedCardRowProps) {
  return (
    <li>
      <Link
        href={href}
        className="-mx-2 flex min-h-12 items-center gap-3 rounded-md px-2 transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <span aria-hidden className={cn("h-6 w-9 shrink-0 rounded-sm", face)} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{title}</span>
          <span className="block truncate font-mono text-xs text-muted-foreground tabular-nums">{meta}</span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  );
}

function ContactRow({ label, contact }: { label: string; contact?: Contact }) {
  return (
    <div className="flex min-h-12 flex-col justify-center py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 min-w-0 text-sm font-medium">
        {contact ? (
          <Link
            href={`/emails-mobile?id=${contact.id}`}
            className="inline-flex max-w-full items-center gap-1 truncate rounded-sm underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span className="truncate">{contact.value}</span>
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </dd>
    </div>
  );
}

export function BankAccountDetails({
  account,
  debitCards,
  autopayCards,
  mobile,
  email,
  showBalance,
  onEdit,
  onCopy,
  onShare,
  onMakePrimary,
  onDelete,
}: BankAccountDetailsProps) {
  const bankName = bankNameOf(account.bank, account.bankName);
  const linkedCount = debitCards.length + autopayCards.length;

  return (
    <div
      id={STRIP_PANEL_ID}
      role="tabpanel"
      aria-labelledby={stripTabId(account.id)}
      className="space-y-4 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200"
    >
      <section aria-label={`${bankName} account details`} className="rounded-xl border bg-card shadow-card">
        <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between md:p-5">
          <div className="flex min-w-0 items-center gap-3">
            <BankMark bank={account.bank} size="lg" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-base font-semibold tracking-tight">{bankName}</h2>
                {account.primary && (
                  <Badge variant="secondary" className="shrink-0">
                    Primary
                  </Badge>
                )}
              </div>
              <p className="truncate text-sm text-muted-foreground">{[account.nickname, account.type].filter(Boolean).join(" · ")}</p>
            </div>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" className="h-11 flex-1 sm:h-9 sm:flex-none" onClick={onCopy}>
              <ClipboardCopy aria-hidden />
              Copy details
            </Button>
            <Button variant="outline" className="h-11 flex-1 sm:h-9 sm:flex-none" onClick={onEdit}>
              <Pencil aria-hidden />
              Edit
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" className="size-11 shrink-0 sm:size-9" aria-label="More actions">
                  <MoreHorizontal aria-hidden />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onSelect={onShare}>
                  <Share2 aria-hidden />
                  Share details
                </DropdownMenuItem>
                {!account.primary && (
                  <DropdownMenuItem onSelect={onMakePrimary}>
                    <Star aria-hidden />
                    Make primary
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                  <Trash2 aria-hidden />
                  Delete account
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="grid grid-cols-1 border-t lg:grid-cols-2 lg:divide-x">
          <div className="space-y-4 p-4 md:p-5">
            <div className="rounded-lg bg-subtle p-3">
              <p className="text-xs text-muted-foreground">Available balance</p>
              <p
                key={String(showBalance)}
                className="mt-0.5 truncate font-mono text-metric tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
              >
                {account.balance === undefined ? "Not added" : showBalance ? formatInr(account.balance) : MASKED_AMOUNT}
              </p>
              {account.balanceUpdatedOn && <p className="mt-0.5 text-xs text-muted-foreground">Updated {formatDateTime(account.balanceUpdatedOn)}</p>}
            </div>

            <dl className="divide-y">
              <div className="flex min-h-12 flex-col justify-center py-1">
                <dt className="text-xs text-muted-foreground">Account number</dt>
                <dd>
                  <MaskedValue value={account.accountNumber} label="Account number" className="-mr-1.5" />
                </dd>
              </div>
              <CopyField label="IFSC" value={account.ifsc} mono />
              <CopyField label="Account holder" value={account.holder} />
              {account.upiId && <CopyField label="UPI ID" value={account.upiId} mono />}
            </dl>
          </div>

          <section aria-labelledby="linked-cards-title" className="space-y-1 border-t p-4 md:p-5 lg:border-t-0">
            <div className="flex min-h-8 items-center justify-between gap-2">
              <h3 id="linked-cards-title" className="text-sm font-semibold tracking-tight">
                Linked cards
              </h3>
              <div className="flex items-center gap-2">
                {linkedCount > 0 && <span className="text-xs text-muted-foreground">{plural(linkedCount, "card")}</span>}
                <Button asChild variant="ghost" size="sm" className="h-11 text-muted-foreground md:h-8">
                  <Link href={`/debit-cards?new=1&account=${account.id}`}>
                    <Plus aria-hidden />
                    Add debit card
                  </Link>
                </Button>
              </div>
            </div>
            {linkedCount === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">No cards linked to this account yet.</p>
            ) : (
              <ul className="space-y-1">
                {debitCards.map((card) => (
                  <LinkedCardRow
                    key={card.id}
                    href={`/debit-cards?id=${card.id}`}
                    face={banks[account.bank].face}
                    title={card.nickname || `${bankName} debit card`}
                    meta={`Debit •••• ${lastFour(card.number)} · ${card.expiry}`}
                  />
                ))}
                {autopayCards.map((card) => (
                  <LinkedCardRow
                    key={card.id}
                    href={`/credit-cards?id=${card.id}`}
                    face={banks[card.bank].face}
                    title={card.nickname || `${bankNameOf(card.bank, card.bankName)} credit card`}
                    meta={`Credit •••• ${lastFour(card.number)} · Autopay`}
                  />
                ))}
              </ul>
            )}
          </section>
        </div>

        <p className="flex items-center gap-1.5 rounded-b-xl border-t bg-subtle px-4 py-2.5 text-xs text-muted-foreground md:px-5">
          <Lock className="size-3.5" aria-hidden />
          Stored only in your vault
        </p>
      </section>

      <RelatedItemsSection
        hideImplicit={["debitCards", "creditCards"]}
        item={{ collection: "bankAccounts", id: account.id }}
        title="Related items"
        className="rounded-xl border bg-card p-4 shadow-card md:p-5"
      />

      <DetailAccordion>
        <DetailAccordionSection value="branch" title="Branch" icon={Building2} meta={account.branch || undefined}>
          <dl className="divide-y">
            <CopyField label="Branch" value={account.branch} />
            <CopyField label="Branch address" value={account.branchAddress} />
            <CopyField label="MICR" value={account.micr} mono />
            <CopyField label="SWIFT / BIC" value={account.swift} mono />
          </dl>
        </DetailAccordionSection>
        <DetailAccordionSection value="info" title="Account info" icon={UserRound}>
          <dl className="divide-y">
            <CopyField label="Account type" value={account.type} copyable={false} />
            <CopyField label={banks[account.bank].customerIdLabel} value={account.customerId} mono />
            {account.jointHolder && <CopyField label="Joint holder" value={account.jointHolder} />}
            <CopyField label="Nominee" value={account.nominee} copyable={false} />
            <CopyField label="Opened on" value={account.openedOn && formatDate(account.openedOn)} copyable={false} />
            <ContactRow label="Registered mobile" contact={mobile} />
            <ContactRow label="Registered email" contact={email} />
          </dl>
        </DetailAccordionSection>
        {account.customFields.length > 0 && (
          <DetailAccordionSection value="custom" title="Custom fields" icon={ListPlus} meta={account.customFields.length}>
            <dl className="divide-y">
              {account.customFields.map((field) => (
                <CopyField key={field.id} label={field.label} value={field.value} />
              ))}
            </dl>
          </DetailAccordionSection>
        )}
      </DetailAccordion>
    </div>
  );
}
