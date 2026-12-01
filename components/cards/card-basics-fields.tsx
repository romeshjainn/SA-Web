"use client";

import type { CardNetwork } from "@/lib/types";
import { networkLabels, type CardBasicsErrors } from "@/lib/cards";
import { cardExpiryField, cardNumberField, detectCardNetwork, formatCardExpiryInput } from "@/lib/validation/card";
import { CardNumberInput } from "@/components/common/card-number-input";
import { FormattedInput } from "@/components/common/formatted-input";
import { FormField } from "@/components/common/form-field";

export type CardBasicsPatch = { number?: string; expiry?: string; network?: CardNetwork };

type CardBasicsFieldsProps = {
  idPrefix: string;
  number: string;
  expiry: string;
  errors?: CardBasicsErrors;
  required?: boolean;
  onChange: (patch: CardBasicsPatch) => void;
  children?: React.ReactNode;
};

const isDigit = (char: string) => char >= "0" && char <= "9";

export function cardNumberId(idPrefix: string) {
  return `${idPrefix}-number`;
}

export function cardExpiryId(idPrefix: string) {
  return `${idPrefix}-expiry`;
}

export function CardBasicsFields({ idPrefix, number, expiry, errors = {}, required = true, onChange, children }: CardBasicsFieldsProps) {
  const detected = detectCardNetwork(number);
  const numberHint = detected ? `${networkLabels[detected]} card detected` : cardNumberField.hint;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField id={cardNumberId(idPrefix)} label="Card number" required={required} optional={!required} error={errors.number} hint={numberHint} className="sm:col-span-2">
        {(control) => (
          <CardNumberInput
            {...control}
            value={number}
            onValueChange={(value, network) => onChange(network ? { number: value, network } : { number: value })}
          />
        )}
      </FormField>
      <FormField id={cardExpiryId(idPrefix)} label="Expiry" required={required} optional={!required} error={errors.expiry} hint={cardExpiryField.hint}>
        {(control) => (
          <FormattedInput
            {...cardExpiryField.input}
            {...control}
            value={expiry}
            format={formatCardExpiryInput}
            isSignificant={isDigit}
            onValueChange={(value) => onChange({ expiry: value })}
          />
        )}
      </FormField>
      {children}
    </div>
  );
}
