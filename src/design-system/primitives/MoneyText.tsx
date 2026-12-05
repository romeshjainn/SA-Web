import type { ComponentProps } from "react";
import { cx } from "../utils/cx";

export interface MoneyTextProps extends Omit<ComponentProps<"span">, "children"> {
  /** Amount in major units (e.g. 1234.5 = ₹1,234.50). */
  amount: number;
  /** ISO 4217 code (default INR). */
  currency?: string;
  /** BCP 47 locale (default en-IN → lakh/crore grouping). */
  locale?: string;
  /** "auto" colours negatives with the danger token; "neutral" never colours. */
  tone?: "auto" | "neutral";
  /** Extra Intl options, e.g. { maximumFractionDigits: 0 } or { notation: "compact" }. */
  format?: Intl.NumberFormatOptions;
}

export function formatMoney(
  amount: number,
  currency = "INR",
  locale = "en-IN",
  format?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency, ...format }).format(amount);
}

/** Money with tabular numerals. Negative amounts keep their minus sign (not colour-only). */
export function MoneyText({ amount, currency = "INR", locale = "en-IN", tone = "auto", format, className, ...rest }: MoneyTextProps) {
  const negative = amount < 0;
  return (
    <span
      className={cx("tabular whitespace-nowrap", tone === "auto" && negative && "text-danger", className)}
      data-negative={negative || undefined}
      {...rest}
    >
      {formatMoney(amount, currency, locale, format)}
    </span>
  );
}
