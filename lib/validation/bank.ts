import { codeInput, isBlank, numericInput, type FieldMeta, type ValidateOptions, type ValidationError } from "@/lib/validation/types";

const strip = (value: string) => value.replace(/[\s-]/g, "");

export const IFSC_PATTERN = /^[A-Z]{4}0[A-Z0-9]{6}$/;

export function normalizeIfsc(value: string) {
  return strip(value).toUpperCase();
}

export function ifscBankCode(value: string) {
  const ifsc = normalizeIfsc(value);
  return IFSC_PATTERN.test(ifsc) ? ifsc.slice(0, 4) : null;
}

export function validateIfsc(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the IFSC" : null;
  const ifsc = normalizeIfsc(value);
  if (!/^[A-Z0-9]+$/.test(ifsc)) return "IFSC has only letters and digits";
  if (ifsc.length !== 11) return "IFSC is 11 characters, like HDFC0001234";
  if (!/^[A-Z]{4}/.test(ifsc)) return "IFSC starts with 4 letters for the bank, like HDFC";
  if (ifsc[4] !== "0") return "The 5th character of an IFSC is always 0";
  return IFSC_PATTERN.test(ifsc) ? null : "IFSC is 11 characters, like HDFC0001234";
}

export const ifscField: FieldMeta = {
  input: codeInput({ maxLength: 11, placeholder: "HDFC0001234" }),
  hint: "11 characters, printed on your cheque book or passbook",
};

export function normalizeMicr(value: string) {
  return strip(value);
}

export function validateMicr(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the MICR code" : null;
  return /^\d{9}$/.test(normalizeMicr(value)) ? null : "MICR code is 9 digits";
}

export const micrField: FieldMeta = {
  input: numericInput({ maxLength: 9, placeholder: "400240015" }),
  hint: "9 digits, printed at the bottom of a cheque",
};

export const SWIFT_PATTERN = /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}(?:[A-Z0-9]{3})?$/;

export function normalizeSwift(value: string) {
  return strip(value).toUpperCase();
}

export function validateSwift(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the SWIFT / BIC code" : null;
  const swift = normalizeSwift(value);
  if (swift.length !== 8 && swift.length !== 11) return "SWIFT / BIC is 8 or 11 characters, like HDFCINBB";
  return SWIFT_PATTERN.test(swift) ? null : "Enter a valid SWIFT / BIC code, like HDFCINBBXXX";
}

export const swiftField: FieldMeta = {
  input: codeInput({ maxLength: 11, placeholder: "HDFCINBB" }),
  hint: "8 or 11 characters, for international transfers",
};

export const UPI_PATTERN = /^[a-z0-9][a-z0-9._-]{1,255}@[a-z][a-z0-9]{1,63}$/;

export function normalizeUpiId(value: string) {
  return value.trim().toLowerCase();
}

export function validateUpiId(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the UPI ID" : null;
  const upi = normalizeUpiId(value);
  if (/\s/.test(upi)) return "UPI IDs can't contain spaces";
  if ((upi.match(/@/g) ?? []).length !== 1) return "Enter a UPI ID like name@okhdfcbank";
  return UPI_PATTERN.test(upi) ? null : "Enter a UPI ID like name@okhdfcbank";
}

export const upiIdField: FieldMeta = {
  input: {
    type: "text",
    inputMode: "email",
    autoComplete: "off",
    autoCapitalize: "none",
    autoCorrect: "off",
    spellCheck: false,
    maxLength: 320,
    placeholder: "name@okhdfcbank",
  },
  hint: "Like name@okhdfcbank or 9876543210@ybl",
};

export const ACCOUNT_NUMBER_MIN = 6;
export const ACCOUNT_NUMBER_MAX = 18;

export function normalizeAccountNumber(value: string) {
  return strip(value);
}

export function validateAccountNumber(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter the account number" : null;
  const digits = normalizeAccountNumber(value);
  if (!/^\d+$/.test(digits)) return "Account numbers contain digits only";
  if (digits.length < ACCOUNT_NUMBER_MIN || digits.length > ACCOUNT_NUMBER_MAX) {
    return `Account numbers are ${ACCOUNT_NUMBER_MIN} to ${ACCOUNT_NUMBER_MAX} digits`;
  }
  return null;
}

export const accountNumberField: FieldMeta = {
  input: numericInput({ maxLength: 22, placeholder: "50100123456789" }),
  hint: `${ACCOUNT_NUMBER_MIN} to ${ACCOUNT_NUMBER_MAX} digits, leading zeros kept`,
};
