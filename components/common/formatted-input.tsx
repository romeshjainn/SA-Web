"use client";

import { cn } from "@/lib/utils";
import { reformatWithCaret } from "@/lib/validation/caret";
import { Input } from "@/components/ui/input";
import { inputClass } from "@/components/common/form-field";

type FormattedInputProps = Omit<React.ComponentProps<typeof Input>, "value" | "onChange" | "defaultValue"> & {
  value: string;
  format: (value: string) => string;
  onValueChange: (value: string) => void;
  isSignificant?: (char: string) => boolean;
  mono?: boolean;
};

export function FormattedInput({ value, format, onValueChange, isSignificant, mono = true, className, ...props }: FormattedInputProps) {
  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const inputType = (event.nativeEvent as InputEvent).inputType ?? "";
    const caret = input.selectionStart ?? input.value.length;
    const next = reformatWithCaret(value, input.value, caret, format, isSignificant, inputType === "deleteContentForward" ? "forward" : "backward");
    input.value = next.value;
    if (document.activeElement === input) input.setSelectionRange(next.caret, next.caret);
    onValueChange(next.value);
  }

  return <Input value={value} onChange={handleChange} className={cn(inputClass, mono && "font-mono tabular-nums", className)} {...props} />;
}
