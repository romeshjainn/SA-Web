"use client";

import { useState } from "react";
import { toast } from "sonner";
import type { BankAccount, Holding, HoldingKind } from "@/lib/types";
import { HOLDING_KINDS, holdingKinds, sumMoney, type MoneyEntry } from "@/lib/money";
import { nowIso } from "@/lib/format";
import { byId } from "@/lib/selectors";
import { useVault } from "@/lib/vault-store";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { BankBalanceForm } from "@/components/money/bank-balance-form";
import { HoldingForm } from "@/components/money/holding-form";
import { MoveMoneyForm } from "@/components/money/move-money-form";

type Form =
  | { type: "holding"; kinds: HoldingKind[]; holding?: Holding }
  | { type: "bank"; account: BankAccount }
  | { type: "move" };

export function useMoneyEditor(startAdding = false) {
  const { bankAccounts, holdings, actions } = useVault();
  const addableKinds = HOLDING_KINDS.filter((kind) => kind !== "cash" || !holdings.some((holding) => holding.kind === "cash"));
  const [form, setForm] = useState<Form>({ type: "holding", kinds: addableKinds });
  const [open, setOpen] = useState(startAdding);
  const [session, setSession] = useState(0);
  const [prevStartAdding, setPrevStartAdding] = useState(startAdding);
  const [deleting, setDeleting] = useState<Holding | undefined>();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function openForm(next: Form) {
    setForm(next);
    setSession((value) => value + 1);
    setOpen(true);
  }

  if (startAdding !== prevStartAdding) {
    setPrevStartAdding(startAdding);
    if (startAdding) openForm({ type: "holding", kinds: addableKinds });
  }

  function setBankBalance(account: BankAccount, balance: number | undefined) {
    actions.save("bankAccounts", { ...account, balance, balanceUpdatedOn: balance === undefined ? undefined : nowIso() });
  }

  function saveHolding(holding: Holding) {
    const isNew = !byId(holdings, holding.id);
    actions.save("holdings", holding);
    setOpen(false);
    toast.success(`${holdingKinds[holding.kind].label} ${isNew ? "added" : "saved"}`);
  }

  function saveBalance(id: string, balance: number | undefined) {
    const account = byId(bankAccounts, id);
    setOpen(false);
    if (!account) return;
    setBankBalance(account, balance);
    toast.success("Balance saved");
  }

  function applyDelta(entry: MoneyEntry, delta: number) {
    const amount = sumMoney([entry.amount, delta]);
    if (entry.source.type === "bank") setBankBalance(entry.source.account, amount);
    else actions.save("holdings", { ...entry.source.holding, amount });
  }

  function move(from: MoneyEntry, to: MoneyEntry, amount: number) {
    applyDelta(from, -amount);
    applyDelta(to, amount);
    setOpen(false);
    toast.success(`Moved from ${from.title} to ${to.title}`);
  }

  function handleDelete() {
    if (!deleting) return;
    const undo = actions.remove("holdings", deleting.id);
    setConfirmOpen(false);
    toast.success(`${deleting.name} deleted`, { action: { label: "Undo", onClick: undo } });
  }

  const overlays = (
    <>
      {form.type === "holding" && (
        <HoldingForm key={session} open={open} onOpenChange={setOpen} holding={form.holding} kinds={form.kinds} onSave={saveHolding} />
      )}
      {form.type === "bank" && (
        <BankBalanceForm
          key={session}
          open={open}
          onOpenChange={setOpen}
          account={form.account}
          onSave={(balance) => saveBalance(form.account.id, balance)}
        />
      )}
      {form.type === "move" && <MoveMoneyForm key={session} open={open} onOpenChange={setOpen} onMove={move} />}
      <ConfirmDeleteDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Delete ${deleting?.name ?? ""}?`}
        description="It will be removed from your total. You can undo right after deleting."
        onConfirm={handleDelete}
      />
    </>
  );

  return {
    overlays,
    add: (kinds: HoldingKind[] = addableKinds) => openForm({ type: "holding", kinds }),
    move: () => openForm({ type: "move" }),
    edit: ({ source }: MoneyEntry) =>
      openForm(
        source.type === "bank"
          ? { type: "bank", account: source.account }
          : { type: "holding", kinds: [source.holding.kind], holding: source.holding }
      ),
    requestDelete: ({ source }: MoneyEntry) => {
      if (source.type !== "holding") return;
      setDeleting(source.holding);
      setConfirmOpen(true);
    },
  };
}
