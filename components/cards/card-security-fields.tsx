"use client";

import { cn } from "@/lib/utils";
import type { CardNetwork } from "@/lib/types";
import { networkLabels, networkShortLabels } from "@/lib/cards";
import { cvvField, cvvLength } from "@/lib/validation/card";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { FormField } from "@/components/common/form-field";
import { SecretInput } from "@/components/common/secret-input";

type CardSecurityFieldsProps = {
  idPrefix: string;
  cvv: string;
  network?: CardNetwork;
  detected: boolean;
  cvvError?: string;
  networkError?: string;
  onChange: (patch: { cvv?: string; network?: CardNetwork }) => void;
};

const { inputMode, autoComplete, placeholder } = cvvField.input;
const cvvAttrs = { inputMode, autoComplete, placeholder };

export function cardCvvId(idPrefix: string) {
  return `${idPrefix}-cvv`;
}

export function cardNetworkId(idPrefix: string) {
  return `${idPrefix}-network`;
}

export function CardSecurityFields({ idPrefix, cvv, network, detected, cvvError, networkError, onChange }: CardSecurityFieldsProps) {
  const length = cvvLength(network);
  const networks = Object.keys(networkLabels) as CardNetwork[];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <FormField
        id={cardCvvId(idPrefix)}
        label="CVV"
        optional
        error={cvvError}
        hint={length ? `${length} digits${network === "amex" ? ", on the front of the card" : ", on the back of the card"}` : cvvField.hint}
      >
        {(control) => (
          <SecretInput
            {...cvvAttrs}
            {...control}
            label="CVV"
            mono
            value={cvv}
            maxLength={length ?? 4}
            onChange={(event) => onChange({ cvv: event.target.value.replace(/\D/g, "").slice(0, length ?? 4) })}
          />
        )}
      </FormField>

      <div role="group" aria-labelledby={`${idPrefix}-network-label`} className="space-y-1.5 sm:col-span-2">
        <span id={`${idPrefix}-network-label`} className="text-xs font-medium text-muted-foreground">
          Network
        </span>
        <ToggleGroup
          id={cardNetworkId(idPrefix)}
          type="single"
          variant="outline"
          value={network ?? ""}
          onValueChange={(value) => value && onChange({ network: value as CardNetwork })}
          aria-invalid={Boolean(networkError)}
          aria-describedby={`${idPrefix}-network-message`}
          className={cn("w-full", networkError && "rounded-lg ring-1 ring-destructive")}
        >
          {networks.map((item) => (
            <ToggleGroupItem key={item} value={item} aria-label={networkLabels[item]} className="h-11 min-w-0 flex-1 px-2 md:h-9">
              {networkShortLabels[item]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {networkError ? (
          <p id={`${idPrefix}-network-message`} className="text-xs text-destructive">
            {networkError}
          </p>
        ) : (
          <p id={`${idPrefix}-network-message`} className="text-xs text-muted-foreground">
            {detected ? "Detected from the card number. Change it if it looks wrong." : "Choose the one printed on your card."}
          </p>
        )}
      </div>
    </div>
  );
}
