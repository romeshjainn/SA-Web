import type { InputHTMLAttributes } from "react";

export type ValidationError = string | null;

export type ValidateOptions = {
  required?: boolean;
};

export type InputAttrs = Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "inputMode" | "autoComplete" | "maxLength" | "placeholder" | "autoCapitalize" | "autoCorrect" | "spellCheck" | "enterKeyHint"
>;

export type FieldMeta = {
  input: InputAttrs;
  hint: string;
};

export function isBlank(value: string | null | undefined): value is "" | null | undefined {
  return !value || !value.trim();
}

export function compact(value: string) {
  return value.replace(/[\s-]/g, "");
}

const CODE_INPUT = { autoCapitalize: "characters", autoCorrect: "off", spellCheck: false } as const;

export function codeInput(attrs: InputAttrs): InputAttrs {
  return { type: "text", autoComplete: "off", ...CODE_INPUT, ...attrs };
}

export function numericInput(attrs: InputAttrs): InputAttrs {
  return { type: "text", inputMode: "numeric", autoComplete: "off", autoCorrect: "off", spellCheck: false, ...attrs };
}
