"use client";

import { SuggestionInput, type SuggestionInputProps } from "./SuggestionInput";

export type EmailFieldProps = Omit<SuggestionInputProps, "type" | "inputMode">;

/**
 * Email input (type=email, inputMode=email, autocomplete=email, no spellcheck/autocapitalise).
 * Pass `suggestions` to offer previously used addresses (A02; data arrives in Phase 06).
 */
export function EmailField({ autoComplete = "email", ...props }: EmailFieldProps) {
  return (
    <SuggestionInput
      type="email"
      inputMode="email"
      autoComplete={autoComplete}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      {...props}
    />
  );
}
