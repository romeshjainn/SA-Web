import type { CreditCard } from "@/lib/types";
import { MASKED_AMOUNT, daysUntil, formatInr, formatShortDate, todayIso } from "@/lib/format";

export function amount(value: number, visible: boolean) {
  return visible ? formatInr(value) : MASKED_AMOUNT;
}

export function ordinal(day: number) {
  const suffixes = ["th", "st", "nd", "rd"];
  const value = day % 100;
  return `${day}${suffixes[(value - 20) % 10] ?? suffixes[value] ?? suffixes[0]}`;
}

export function utilizationOf(card: Pick<CreditCard, "outstanding" | "creditLimit">) {
  return card.creditLimit > 0 ? (card.outstanding / card.creditLimit) * 100 : 0;
}

export function availableOf(card: Pick<CreditCard, "outstanding" | "creditLimit">) {
  return Math.max(0, card.creditLimit - card.outstanding);
}

export const HEALTHY_UTILIZATION = 30;

export const CREDIT_LIMIT_MAX = 100_000_000;

export type UtilizationTone = "low" | "medium" | "high";

export function utilizationTone(value: number): UtilizationTone {
  if (value >= 60) return "high";
  if (value >= HEALTHY_UTILIZATION) return "medium";
  return "low";
}

export function annualFeeLabel(fee?: number) {
  if (fee === undefined) return undefined;
  return fee === 0 ? "Lifetime free" : formatInr(fee);
}

function isoForDay(year: number, month: number, day: number) {
  const first = new Date(Date.UTC(year, month, 1));
  const y = first.getUTCFullYear();
  const m = first.getUTCMonth();
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`;
}

function parts(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return { year, month: month - 1, day };
}

export function lastStatementDate(statementDay: number, today = todayIso()) {
  const { year, month } = parts(today);
  const thisMonth = isoForDay(year, month, statementDay);
  return thisMonth <= today ? thisMonth : isoForDay(year, month - 1, statementDay);
}

export function nextDateForDay(day: number, today = todayIso()) {
  const { year, month } = parts(today);
  const thisMonth = isoForDay(year, month, day);
  return thisMonth >= today ? thisMonth : isoForDay(year, month + 1, day);
}

export function dueDateFor(card: Pick<CreditCard, "statementDay" | "dueDay">, today = todayIso()) {
  const statement = lastStatementDate(card.statementDay, today);
  const { year, month } = parts(statement);
  const sameMonth = isoForDay(year, month, card.dueDay);
  return sameMonth > statement ? sameMonth : isoForDay(year, month + 1, card.dueDay);
}

export function monthDay(iso: string) {
  const [day, month] = formatShortDate(iso).split(" ");
  return { day, month };
}

function relativeDays(days: number) {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${-days} days ago`;
}

export type PaymentTone = "paid" | "overdue" | "autopay" | "urgent" | "upcoming";

export type PaymentStatus = { tone: PaymentTone; label: string; when: string; dueDate: string; daysLeft: number };

export function getPaymentStatus(card: CreditCard, today = todayIso()): PaymentStatus {
  const dueDate = dueDateFor(card, today);
  const daysLeft = daysUntil(dueDate, today);
  const when = relativeDays(daysLeft);

  if (card.outstanding <= 0) return { tone: "paid", label: "Paid for this cycle", when, dueDate, daysLeft };
  if (daysLeft < 0) {
    return { tone: "overdue", label: `Overdue by ${-daysLeft} ${daysLeft === -1 ? "day" : "days"}`, when, dueDate, daysLeft };
  }
  if (card.autopay) return { tone: "autopay", label: `Autopay ${when}`, when, dueDate, daysLeft };
  if (daysLeft <= 5) return { tone: "urgent", label: `Due ${when}`, when, dueDate, daysLeft };
  return { tone: "upcoming", label: `Due ${when}`, when, dueDate, daysLeft };
}

export function canMarkPaid(card: CreditCard, status: PaymentStatus) {
  return status.tone !== "paid" && (!card.autopay || status.tone === "overdue");
}

export const paymentToneClass: Record<PaymentTone, string> = {
  paid: "text-success",
  autopay: "text-success",
  overdue: "text-destructive",
  urgent: "text-warning",
  upcoming: "text-muted-foreground",
};

export type BillingAmounts = { creditLimit?: number; outstanding?: number; minimumDue?: number };

export function billingWarning({ creditLimit, outstanding, minimumDue }: BillingAmounts) {
  if (creditLimit !== undefined && outstanding !== undefined && outstanding > creditLimit) {
    return "Outstanding is more than the credit limit. Double-check both amounts.";
  }
  if (minimumDue !== undefined && minimumDue > (outstanding ?? 0)) {
    return outstanding === undefined
      ? "Minimum due is set but outstanding is empty. Add the outstanding amount from your statement."
      : "Minimum due is more than the outstanding amount. Double-check both amounts.";
  }
  return null;
}
