"use client";

import { useState } from "react";
import { Eye, EyeOff, Landmark, Plus } from "lucide-react";
import { toast } from "sonner";
import type { BankAccount } from "@/lib/types";
import { bankNameOf } from "@/lib/banks";
import { MASKED_AMOUNT, formatInr, lastFour, plural } from "@/lib/format";
import { byId, cardsForAccount } from "@/lib/selectors";
import { copyText } from "@/lib/use-copy";
import { useVault, useTrackAccess } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { SelectableStrip } from "@/components/common/selectable-strip";
import { BankAccountCard } from "@/components/bank-accounts/bank-account-card";
import { BankAccountDetails } from "@/components/bank-accounts/bank-account-details";
import { BankAccountForm } from "@/components/bank-accounts/bank-account-form";

type BankAccountsViewProps = { initialId?: string; startAdding?: boolean };

function detailsText(account: BankAccount) {
  return [
    `Account holder: ${account.holder}`,
    `Account number: ${account.accountNumber}`,
    `IFSC: ${account.ifsc}`,
    `Bank: ${bankNameOf(account.bank, account.bankName)}`,
    account.branch && `Branch: ${account.branch}`,
    `Account type: ${account.type}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function BankAccountsView({ initialId, startAdding = false }: BankAccountsViewProps) {
  const { bankAccounts, debitCards, creditCards, contacts, preferences, actions } = useVault();
  const [showBalances, setShowBalances] = useState(!preferences.maskByDefault);
  const [selectedId, setSelectedId] = useState(initialId ?? "");
  const [prevInitialId, setPrevInitialId] = useState(initialId);
  const [formOpen, setFormOpen] = useState(startAdding);
  const [formSession, setFormSession] = useState(0);
  const [prevStartAdding, setPrevStartAdding] = useState(startAdding);
  const [editing, setEditing] = useState<BankAccount | undefined>();
  const [deleting, setDeleting] = useState<BankAccount | undefined>();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (initialId !== prevInitialId) {
    setPrevInitialId(initialId);
    if (initialId) setSelectedId(initialId);
  }
  if (startAdding !== prevStartAdding) {
    setPrevStartAdding(startAdding);
    if (startAdding) {
      setEditing(undefined);
      setFormSession((session) => session + 1);
      setFormOpen(true);
    }
  }

  const primary = bankAccounts.find((account) => account.primary) ?? bankAccounts[0];
  const selected = byId(bankAccounts, selectedId) ?? primary;
  useTrackAccess("bankAccounts", selected?.id);
  const total = bankAccounts.reduce((sum, account) => sum + (account.balance ?? 0), 0);
  const autopayFor = (id: string) => creditCards.filter((card) => card.autopayAccountId === id);
  const deletingCards = deleting ? cardsForAccount({ debitCards }, deleting.id) : [];
  const deletingAutopay = deleting ? autopayFor(deleting.id) : [];

  function openForm(account?: BankAccount) {
    setEditing(account);
    setFormSession((session) => session + 1);
    setFormOpen(true);
  }

  function share(account: BankAccount) {
    const text = detailsText(account);
    if (navigator.share) {
      navigator.share({ title: `${bankNameOf(account.bank, account.bankName)} account details`, text }).catch(() => {});
      return;
    }
    copyText(text, "account details");
  }

  function makePrimary(account: BankAccount) {
    for (const item of bankAccounts) {
      const next = item.id === account.id;
      if (Boolean(item.primary) !== next) actions.save("bankAccounts", { ...item, primary: next });
    }
    toast.success(`${bankNameOf(account.bank, account.bankName)} is now your primary account`);
  }

  function handleSave(account: BankAccount) {
    const isNew = !byId(bankAccounts, account.id);
    actions.save("bankAccounts", isNew ? { ...account, primary: bankAccounts.length === 0 } : account);
    setSelectedId(account.id);
    setFormOpen(false);
    toast.success(isNew ? "Bank account added" : "Bank account saved");
  }

  function requestDelete(account: BankAccount) {
    setDeleting(account);
    setConfirmOpen(true);
  }

  function handleDelete() {
    if (!deleting) return;
    const undo = actions.remove("bankAccounts", deleting.id);
    setConfirmOpen(false);
    toast.success(`${bankNameOf(deleting.bank, deleting.bankName)} account deleted`, {
      description: deletingCards.length > 0 ? `${plural(deletingCards.length, "debit card")} deleted with it` : undefined,
      action: { label: "Undo", onClick: undo },
    });
  }

  const form = (
    <BankAccountForm key={formSession} open={formOpen} onOpenChange={setFormOpen} account={editing} onSave={handleSave} />
  );

  const confirm = (
    <ConfirmDeleteDialog
      open={confirmOpen}
      onOpenChange={setConfirmOpen}
      title={`Delete ${deleting ? bankNameOf(deleting.bank, deleting.bankName) : ""} account?`}
      confirmLabel="Delete account"
      onConfirm={handleDelete}
      description={
        deleting && (
          <span className="block space-y-2">
            <span className="block">
              {[deleting.nickname, `•••• ${lastFour(deleting.accountNumber)}`].filter(Boolean).join(" ")} will be removed from your
              vault.
            </span>
            {deletingCards.length > 0 && (
              <span className="block">
                {deletingCards.length === 1 ? "Its debit card is" : `Its ${deletingCards.length} debit cards are`} deleted too, because a debit
                card can&apos;t exist without its account:{" "}
                <span className="font-medium text-foreground">
                  {deletingCards.map((card) => `${card.nickname || "Debit card"} •••• ${lastFour(card.number)}`).join(", ")}
                </span>
              </span>
            )}
            {deletingAutopay.length > 0 && (
              <span className="block">
                Autopay turned off for:{" "}
                <span className="font-medium text-foreground">
                  {deletingAutopay.map((card) => `${card.nickname || "Credit card"} •••• ${lastFour(card.number)}`).join(", ")}
                </span>
                . The credit cards themselves stay.
              </span>
            )}
            <span className="block">Links to documents and notes are removed. You can undo right after deleting.</span>
          </span>
        )
      }
    />
  );

  return (
    <>
      {!selected ? (
        <EmptyState
            icon={Landmark}
            title="No bank accounts yet"
            description="Add an account once and its number, IFSC and branch are always a tap away — masked until you need them."
          >
            <Button className="h-11 px-4 md:h-9" onClick={() => openForm()}>
              <Plus aria-hidden />
              Add bank account
            </Button>
          </EmptyState>
      ) : (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight md:text-xl">Your accounts</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {plural(bankAccounts.length, "account")} · Total{" "}
            <span
              key={String(showBalances)}
              className="font-mono font-medium text-foreground tabular-nums motion-safe:animate-in motion-safe:fade-in motion-safe:duration-150"
            >
              {showBalances ? formatInr(total) : MASKED_AMOUNT}
            </span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            aria-pressed={showBalances}
            onClick={() => setShowBalances((value) => !value)}
            className="h-11 px-3 md:h-9"
          >
            {showBalances ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {showBalances ? "Hide balances" : "Show balances"}
          </Button>
          <Button className="h-11 px-3 md:h-9" onClick={() => openForm()}>
            <Plus aria-hidden />
            <span className="sr-only sm:not-sr-only">Add account</span>
          </Button>
        </div>
      </div>

      <SelectableStrip
        items={bankAccounts}
        selectedId={selected.id}
        onSelect={setSelectedId}
        getId={(account) => account.id}
        getLabel={(account) =>
          `${bankNameOf(account.bank, account.bankName)} ${account.nickname}, account ending ${lastFour(account.accountNumber)}`
        }
        label="Your bank accounts"
        noun="Account"
        addLabel="Add account"
        onAdd={() => openForm()}
        itemClassName="w-64 rounded-xl sm:w-72"
        renderItem={(account) => (
          <BankAccountCard
            account={account}
            showBalance={showBalances}
            cardCount={cardsForAccount({ debitCards }, account.id).length + autopayFor(account.id).length}
          />
        )}
      />

      <BankAccountDetails
        key={selected.id}
        account={selected}
        debitCards={cardsForAccount({ debitCards }, selected.id)}
        autopayCards={autopayFor(selected.id)}
        mobile={byId(contacts, selected.mobileId)}
        email={byId(contacts, selected.emailId)}
        showBalance={showBalances}
        onEdit={() => openForm(selected)}
        onCopy={() => copyText(detailsText(selected), "account details")}
        onShare={() => share(selected)}
        onMakePrimary={() => makePrimary(selected)}
        onDelete={() => requestDelete(selected)}
      />

    </div>
      )}
      {form}
      {confirm}
    </>
  );
}
