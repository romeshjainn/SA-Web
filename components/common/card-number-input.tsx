"use client";

import { cardNumberField, detectCardNetwork, formatCardNumber, type CardNetworkId } from "@/lib/validation/card";
import { FormattedInput } from "@/components/common/formatted-input";

type CardNumberInputProps = Omit<React.ComponentProps<typeof FormattedInput>, "format" | "onValueChange" | "isSignificant"> & {
  onValueChange: (value: string, network: CardNetworkId | null) => void;
};

const isDigit = (char: string) => char >= "0" && char <= "9";

export function CardNumberInput({ onValueChange, ...props }: CardNumberInputProps) {
  return (
    <FormattedInput
      {...cardNumberField.input}
      {...props}
      format={formatCardNumber}
      isSignificant={isDigit}
      onValueChange={(value) => onValueChange(value, detectCardNetwork(value))}
    />
  );
}
