"use client";

import { cn } from "@/lib/utils";
import { formatMoneyInput, moneyField, sanitizeMoneyInput } from "@/lib/validation/money";
import { Input } from "@/components/ui/input";
import { inputClass } from "@/components/common/form-field";

type MoneyInputProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "defaultValue" | "type"> & {
  value: string;
  onValueChange: (value: string) => void;
};

export function MoneyInput({ value, onValueChange, onBlur, className, ...props }: MoneyInputProps) {
  return (
    <div className="relative">
      <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-muted-foreground md:text-sm">
        ₹
      </span>
      <Input
        {...moneyField.input}
        {...props}
        value={value}
        onChange={(event) => onValueChange(sanitizeMoneyInput(event.target.value))}
        onBlur={(event) => {
          const formatted = formatMoneyInput(value);
          if (formatted !== value) onValueChange(formatted);
          onBlur?.(event);
        }}
        className={cn(inputClass, "pl-7 font-mono tabular-nums", className)}
      />
    </div>
  );
}
