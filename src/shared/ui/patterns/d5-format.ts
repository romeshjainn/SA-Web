/**
 * Date and number helpers for the design-first screens (investments, net worth, reminders,
 * subscriptions). Pure and timezone-independent (UTC maths on ISO dates) so server and client
 * render the same text. "Today" is fixed so the synthetic data always reads the same way.
 */
export const DESIGN_TODAY = "2026-11-26";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function parts(iso: string): { y: number; m: number; d: number } {
  const [y = "1970", m = "1", d = "1"] = iso.slice(0, 10).split("-");
  return { y: Number(y), m: Number(m), d: Number(d) };
}

function toUtc(iso: string): number {
  const { y, m, d } = parts(iso);
  return Date.UTC(y, m - 1, d);
}

function fromUtc(ms: number): string {
  const dt = new Date(ms);
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${mm}-${dd}`;
}

/** "26 Nov 2026", or "26 Nov" with `year: false`. */
export function formatDate(iso: string, opts: { year?: boolean } = {}): string {
  const { y, m, d } = parts(iso);
  const base = `${d} ${MONTHS[m - 1] ?? ""}`;
  return opts.year === false ? base : `${base} ${y}`;
}

/** "Thu 26 Nov". */
export function formatDayShort(iso: string): string {
  return `${weekdayShort(iso)} ${formatDate(iso, { year: false })}`;
}

export function weekdayShort(iso: string): string {
  return WEEKDAYS[new Date(toUtc(iso)).getUTCDay()] ?? "";
}

/** 0 = Sunday. */
export function weekdayIndex(iso: string): number {
  return new Date(toUtc(iso)).getUTCDay();
}

export function monthLabel(year: number, month1: number): string {
  return `${MONTHS_LONG[month1 - 1] ?? ""} ${year}`;
}

export function monthShort(month1: number): string {
  return MONTHS[month1 - 1] ?? "";
}

export function daysInMonth(year: number, month1: number): number {
  return new Date(Date.UTC(year, month1, 0)).getUTCDate();
}

export function isoFor(year: number, month1: number, day: number): string {
  return fromUtc(Date.UTC(year, month1 - 1, day));
}

export function addDays(iso: string, n: number): string {
  return fromUtc(toUtc(iso) + n * 86_400_000);
}

/** Whole days from `from` to `to` (positive when `to` is later). */
export function daysBetween(from: string, to: string): number {
  return Math.round((toUtc(to) - toUtc(from)) / 86_400_000);
}

/** "Today", "Tomorrow", "Yesterday", "In 4 days", "3 days ago". */
export function relativeDay(iso: string, today = DESIGN_TODAY): string {
  const n = daysBetween(today, iso);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n === -1) return "Yesterday";
  return n > 0 ? `In ${n} days` : `${-n} days ago`;
}

export function datePart(iso: string): { year: number; month: number; day: number } {
  const { y, m, d } = parts(iso);
  return { year: y, month: m, day: d };
}

/** "+12.4%" / "−3.1%" with a real minus sign so it never relies on colour. */
export function formatPercent(value: number, digits = 1): string {
  const abs = Math.abs(value).toFixed(digits);
  if (value > 0) return `+${abs}%`;
  if (value < 0) return `−${abs}%`;
  return `${abs}%`;
}

const inr0 = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const inrCompact = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** "₹12,34,567" (no paise). */
export function inr(value: number): string {
  return inr0.format(value);
}

/** "₹12.3L" style compact label for axes and tooltips. */
export function inrCompactLabel(value: number): string {
  return inrCompact.format(value);
}
