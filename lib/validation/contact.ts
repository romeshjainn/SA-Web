import { isBlank, type FieldMeta, type ValidateOptions, type ValidationError } from "@/lib/validation/types";

export const EMAIL_MAX_LENGTH = 254;

const EMAIL_LOCAL = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const DOMAIN_LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const TLD = /^(?:[A-Za-z]{2,63}|xn--[A-Za-z0-9-]{1,59})$/;

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function isEmail(value: string) {
  const email = value.trim();
  if (email.length > EMAIL_MAX_LENGTH) return false;
  const at = email.lastIndexOf("@");
  if (at <= 0) return false;
  const local = email.slice(0, at);
  const labels = email.slice(at + 1).split(".");
  return (
    local.length <= 64 &&
    EMAIL_LOCAL.test(local) &&
    labels.length >= 2 &&
    labels.every((label) => DOMAIN_LABEL.test(label)) &&
    TLD.test(labels[labels.length - 1])
  );
}

export function validateEmail(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter an email address" : null;
  if (value.trim().length > EMAIL_MAX_LENGTH) return `Email addresses can't be longer than ${EMAIL_MAX_LENGTH} characters`;
  if (/\s/.test(value.trim())) return "Email addresses can't contain spaces";
  return isEmail(value) ? null : "Enter a valid email, like name@example.com";
}

export const emailField: FieldMeta = {
  input: {
    type: "email",
    inputMode: "email",
    autoComplete: "email",
    autoCapitalize: "none",
    autoCorrect: "off",
    spellCheck: false,
    maxLength: EMAIL_MAX_LENGTH,
    placeholder: "name@example.com",
  },
  hint: "Like name@example.com",
};

export type ParsedPhone = { e164: string; country: "IN" | "intl"; national: string };

const PHONE_CHARS = /^\+?[\d\s().-]+$/;

export function parsePhone(value: string): ParsedPhone | null {
  const trimmed = value.trim();
  if (!trimmed || !PHONE_CHARS.test(trimmed) || trimmed.indexOf("+") > 0) return null;
  const international = trimmed.startsWith("+") || trimmed.startsWith("00");
  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("00")) digits = digits.slice(2);

  if (!international) {
    if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
    else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    return /^[6-9]\d{9}$/.test(digits) ? { e164: `+91${digits}`, country: "IN", national: digits } : null;
  }

  if (digits.startsWith("91")) {
    const national = digits.slice(2);
    return /^[6-9]\d{9}$/.test(national) ? { e164: `+${digits}`, country: "IN", national } : null;
  }
  return /^[1-9]\d{7,14}$/.test(digits) ? { e164: `+${digits}`, country: "intl", national: digits } : null;
}

export function normalizePhone(value: string) {
  return parsePhone(value)?.e164 ?? null;
}

export function formatPhone(value: string) {
  const parsed = parsePhone(value);
  if (!parsed) return value.trim();
  if (parsed.country === "IN") return `+91 ${parsed.national.slice(0, 5)} ${parsed.national.slice(5)}`;
  return parsed.e164;
}

export function validatePhone(value: string, { required = false }: ValidateOptions = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter a mobile number" : null;
  const trimmed = value.trim();
  if (!PHONE_CHARS.test(trimmed) || trimmed.indexOf("+") > 0) return "Use digits only, with an optional + country code";
  if (parsePhone(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  const international = trimmed.startsWith("+") || trimmed.startsWith("00");
  if (international && !digits.replace(/^00/, "").startsWith("91")) return "Enter the full international number, like +44 20 7946 0958";
  const national = digits.replace(/^(?:0091|91(?=\d{10}$)|0(?=\d{10}$))/, "");
  if (national.length !== 10) return "Enter a 10-digit mobile number, like 98765 43210";
  return "Indian mobile numbers start with 6, 7, 8 or 9";
}

export const phoneField: FieldMeta = {
  input: {
    type: "tel",
    inputMode: "tel",
    autoComplete: "tel",
    autoCorrect: "off",
    spellCheck: false,
    maxLength: 20,
    placeholder: "98765 43210",
  },
  hint: "10-digit mobile, or +country code for numbers outside India",
};
