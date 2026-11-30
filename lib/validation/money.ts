import { formatInr } from "@/lib/format";
import { isBlank, type FieldMeta, type ValidateOptions, type ValidationError } from "@/lib/validation/types";

export const MONEY_MAX = 999_999_999_999.99;

function cleanMoney(value: string) {
  return value
    .trim()
    .replace(/^(?:₹|rs\.?|inr)\s*/i, "")
    .replace(/[\s,]/g, "");
}

export function parseMoney(value: string) {
  const cleaned = cleanMoney(value);
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(cleaned)) return undefined;
  const amount = Math.round(Number(cleaned) * 100) / 100;
  return amount <= MONEY_MAX ? amount : undefined;
}

export function validateMoney(value: string, { required = false, max = MONEY_MAX }: ValidateOptions & { max?: number } = {}): ValidationError {
  if (isBlank(value)) return required ? "Enter an amount" : null;
  const cleaned = cleanMoney(value);
  if (cleaned.startsWith("-")) return "Amount can't be negative";
  if (!/^[\d.]+$/.test(cleaned) || (cleaned.match(/\./g) ?? []).length > 1 || cleaned === ".") return "Enter an amount in numbers, like 25,000";
  if (/\.\d{3,}$/.test(cleaned)) return "Use at most 2 decimal places";
  const amount = Number(cleaned);
  return amount > max ? `Amount can't be more than ${formatInr(max)}` : null;
}

export function formatMoney(amount: number) {
  return formatInr(amount);
}

export function sanitizeMoneyInput(value: string) {
  return value.replace(/[^\d.,]/g, "");
}

export function formatMoneyInput(value: string) {
  const amount = parseMoney(value);
  if (amount === undefined) return value;
  const decimals = /\.\d{1,2}$/.test(cleanMoney(value)) || amount % 1 !== 0 ? 2 : 0;
  return new Intl.NumberFormat("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: 2 }).format(amount);
}

export function moneyToInput(amount: number | undefined) {
  return amount === undefined ? "" : formatMoneyInput(String(amount));
}

export const moneyField: FieldMeta = {
  input: {
    type: "text",
    inputMode: "decimal",
    autoComplete: "off",
    autoCorrect: "off",
    spellCheck: false,
    maxLength: 22,
    placeholder: "0",
  },
  hint: "In rupees, up to 2 decimal places",
};
