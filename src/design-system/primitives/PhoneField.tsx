"use client";

import { SuggestionInput, type SuggestionInputProps } from "./SuggestionInput";

export type PhoneFieldProps = Omit<SuggestionInputProps, "type" | "inputMode">;

/**
 * Phone input (type=tel, inputMode=tel, autocomplete=tel).
 * Pass `suggestions` to offer previously used numbers (A02; data arrives in Phase 06).
 */
export function PhoneField({ autoComplete = "tel", ...props }: PhoneFieldProps) {
  return <SuggestionInput type="tel" inputMode="tel" autoComplete={autoComplete} spellCheck={false} {...props} />;
}
