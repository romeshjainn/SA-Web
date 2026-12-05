import { DESIGN_TODAY } from "@/design-data/notes";

const DAY = 86_400_000;
const fmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function formatDate(iso: string): string {
  return fmt.format(new Date(`${iso}T00:00:00Z`));
}

export function daysUntil(iso: string): number {
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${DESIGN_TODAY}T00:00:00Z`)) / DAY);
}

export type ExpiryTone = "danger" | "warning" | "neutral";

export function expiryStatus(iso: string | undefined): { label: string; tone: ExpiryTone } | null {
  if (!iso) return null;
  const d = daysUntil(iso);
  if (d < 0) return { label: `Expired ${-d} days ago`, tone: "danger" };
  if (d === 0) return { label: "Expires today", tone: "danger" };
  if (d <= 30) return { label: `Expires in ${d} days`, tone: "warning" };
  if (d <= 90) return { label: `Expires in ${d} days`, tone: "neutral" };
  return null;
}
