"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import type { Holding, HoldingKind } from "@/lib/types";
import { CASH_ID, HOLDING_NAME_MAX, holdingKinds } from "@/lib/money";
import { newId } from "@/lib/format";
import { moneyToInput, parseMoney, validateLength, validateMoney } from "@/lib/validation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { focusField } from "@/components/cards/focus-field";
import { FormField, inputClass } from "@/components/common/form-field";
import { FormOverlay, useUnsavedChanges } from "@/components/common/form-overlay";
import { MoneyInput } from "@/components/common/money-input";

type HoldingFormProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  holding?: Holding;
  kinds: HoldingKind[];
  onSave: (holding: Holding) => void;
};

type Errors = { name?: string | null; amount?: string | null };

const FORM_ID = "holding-form";

function HoldingFields({ holding, kinds, onSave }: Pick<HoldingFormProps, "holding" | "kinds" | "onSave">) {
  const [kind, setKind] = useState<HoldingKind>(holding?.kind ?? kinds[0]);
  const [name, setName] = useState(holding?.name ?? "");
  const [amount, setAmount] = useState(moneyToInput(holding?.amount));
  const [errors, setErrors] = useState<Errors>({});
  useUnsavedChanges({ name, amount });
  const meta = holdingKinds[kind];
  const isCash = kind === "cash";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found: Errors = {
      name: isCash ? null : validateLength(name, HOLDING_NAME_MAX, { required: true, label: "a name" }),
      amount: validateMoney(amount, { required: true }),
    };
    const value = parseMoney(amount);
    if (found.name || found.amount || value === undefined) {
      flushSync(() => setErrors(found));
      focusField(found.name ? "holding-name" : "holding-amount");
      return;
    }
    onSave({
      id: holding?.id ?? (isCash ? CASH_ID : newId("hold")),
      kind,
      name: isCash ? "Cash" : name.trim(),
      amount: value,
    });
  }

  return (
    <form id={FORM_ID} onSubmit={handleSubmit} noValidate className="space-y-4">
      {!holding && kinds.length > 1 && (
        <div className="space-y-1.5">
          <Label id="holding-kind-label" className="text-xs font-medium text-muted-foreground">
            Type
          </Label>
          <ToggleGroup
            type="single"
            variant="outline"
            value={kind}
            onValueChange={(value) => {
              if (!value) return;
              setKind(value as HoldingKind);
              setErrors({});
            }}
            aria-labelledby="holding-kind-label"
            className="grid w-full grid-cols-2"
          >
            {kinds.map((option) => {
              const Icon = holdingKinds[option].icon;
              return (
                <ToggleGroupItem key={option} value={option} className="h-11 w-full gap-2 last:odd:col-span-2 md:h-9">
                  <Icon aria-hidden />
                  {holdingKinds[option].label}
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        </div>
      )}
      {!isCash && (
        <FormField id="holding-name" label="Name" required error={errors.name}>
          {(control) => (
            <Input
              {...control}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setErrors((current) => ({ ...current, name: null }));
              }}
              maxLength={HOLDING_NAME_MAX}
              placeholder={meta.placeholder}
              autoComplete="off"
              className={inputClass}
            />
          )}
        </FormField>
      )}
      <FormField id="holding-amount" label={meta.amountLabel} required error={errors.amount}>
        {(control) => (
          <MoneyInput
            {...control}
            value={amount}
            onValueChange={(value) => {
              setAmount(value);
              setErrors((current) => ({ ...current, amount: null }));
            }}
          />
        )}
      </FormField>
    </form>
  );
}

export function HoldingForm({ open, onOpenChange, holding, kinds, onSave }: HoldingFormProps) {
  const only = holding?.kind ?? (kinds.length === 1 ? kinds[0] : undefined);

  return (
    <FormOverlay
      open={open}
      onOpenChange={onOpenChange}
      title={`${holding ? "Edit" : "Add"} ${only ? holdingKinds[only].label.toLowerCase() : "money"}`}
      formId={FORM_ID}
      submitLabel="Save"
    >
      <HoldingFields holding={holding} kinds={kinds} onSave={onSave} />
    </FormOverlay>
  );
}
