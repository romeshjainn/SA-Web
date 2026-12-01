"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import type { BankAccount } from "@/lib/types";
import { accountLabel } from "@/lib/selectors";
import { moneyToInput, parseMoney, validateMoney } from "@/lib/validation";
import { focusField } from "@/components/cards/focus-field";
import { FormField } from "@/components/common/form-field";
import { FormOverlay, useUnsavedChanges } from "@/components/common/form-overlay";
import { MoneyInput } from "@/components/common/money-input";

type BankBalanceFormProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  account: BankAccount;
  onSave: (balance: number | undefined) => void;
};

const FORM_ID = "bank-balance-form";
const FIELD_ID = "bank-balance-amount";

function BalanceField({ account, onSave }: Pick<BankBalanceFormProps, "account" | "onSave">) {
  const [balance, setBalance] = useState(moneyToInput(account.balance));
  const [error, setError] = useState<string | null>(null);
  useUnsavedChanges({ balance });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateMoney(balance);
    if (found) {
      flushSync(() => setError(found));
      focusField(FIELD_ID);
      return;
    }
    onSave(parseMoney(balance));
  }

  return (
    <form id={FORM_ID} onSubmit={handleSubmit} noValidate>
      <FormField id={FIELD_ID} label="Current balance" error={error}>
        {(control) => (
          <MoneyInput
            {...control}
            value={balance}
            onValueChange={(value) => {
              setBalance(value);
              setError(null);
            }}
          />
        )}
      </FormField>
    </form>
  );
}

export function BankBalanceForm({ open, onOpenChange, account, onSave }: BankBalanceFormProps) {
  return (
    <FormOverlay open={open} onOpenChange={onOpenChange} title="Edit balance" description={accountLabel(account)} formId={FORM_ID} submitLabel="Save">
      <BalanceField account={account} onSave={onSave} />
    </FormOverlay>
  );
}
