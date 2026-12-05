import { daysUntil } from "@/design-data/vehicles";
import type { BadgeTone } from "@/design-system/primitives";

const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function formatDate(iso: string): string {
  if (!iso) return "—";
  return dateFmt.format(new Date(`${iso}T00:00:00Z`));
}

export function formatKm(km: number): string {
  return `${new Intl.NumberFormat("en-IN").format(km)} km`;
}

export interface ExpiryStatus {
  tone: BadgeTone;
  text: string;
  days: number;
}

/** Plain-language status for a renewal date, e.g. "Renews in 12 days" or "Expired 3 days ago". */
export function expiryStatus(iso: string, verb = "Due"): ExpiryStatus {
  const days = daysUntil(iso);
  if (days < 0) return { tone: "danger", text: `Expired ${-days} ${-days === 1 ? "day" : "days"} ago`, days };
  if (days === 0) return { tone: "danger", text: `${verb} today`, days };
  if (days <= 30) return { tone: "warning", text: `${verb} in ${days} ${days === 1 ? "day" : "days"}`, days };
  return { tone: "neutral", text: `${verb} ${formatDate(iso)}`, days };
}
