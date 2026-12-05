/** Synthetic data for the home overview (ADR-0006). */
import { NW_CATEGORIES, NW_TREND, netWorthSummary, netWorthTotals } from "./net-worth";

/** Overview reads the same figures as Money, so the two pages always agree. */
const NW = netWorthSummary();
const NW_BY_CATEGORY = netWorthTotals();
const NW_LAST = NW_TREND.at(-1)?.value ?? NW.net;
const NW_PREV = NW_TREND.at(-2)?.value ?? NW_LAST;

export const NET_WORTH = {
  total: NW.net,
  assets: NW.owned,
  liabilities: NW.owed,
  changeAmount: NW_LAST - NW_PREV,
  changePercent: NW_PREV ? Math.round(((NW_LAST - NW_PREV) / NW_PREV) * 1000) / 10 : 0,
  asOf: "26 Nov 2026",
  /** Month-end totals, oldest first. */
  trend: NW_TREND,
  /** Assets positive, liabilities negative. */
  breakdown: NW_CATEGORIES.map((c) => ({
    label: c.label,
    amount: c.side === "asset" ? NW_BY_CATEGORY[c.id] : -NW_BY_CATEGORY[c.id],
  })),
};

export interface ComingUp {
  id: string;
  title: string;
  detail: string;
  date: string;
  relative: string;
  href: string;
  urgent?: boolean;
}

export const COMING_UP: ComingUp[] = [
  { id: "r1", title: "Northwind Platinum bill", detail: "₹18,240 due", date: "28 Nov", relative: "in 2 days", href: "/cards", urgent: true },
  { id: "r3", title: "Home insurance renewal", detail: "Example Insurance", date: "14 Dec", relative: "in 18 days", href: "/documents" },
  { id: "r6", title: "Example Mart voucher expires", detail: "₹750 left", date: "20 Dec", relative: "in 24 days", href: "/money" },
  { id: "r4", title: "Hatchback insurance", detail: "Policy ending 2207", date: "9 Jan", relative: "in 44 days", href: "/vehicles" },
  { id: "r5", title: "Fixed deposit matures", detail: "Northwind Bank", date: "2 Feb", relative: "in 68 days", href: "/money" },
];

export interface Nudge {
  id: string;
  title: string;
  detail: string;
  action: string;
  href: string;
}

export const NUDGES: Nudge[] = [
  {
    id: "n1",
    title: "Recovery key not yet confirmed",
    detail: "Without it, a forgotten master password means your vault can't be opened.",
    action: "Confirm recovery key",
    href: "/settings",
  },
  {
    id: "n2",
    title: "2 passwords are reused",
    detail: "Example Mail and Contoso Cloud share a password.",
    action: "Review passwords",
    href: "/passwords",
  },
];

/** Ids into VAULT_ITEMS (design-data/search), most recent first. */
export const RECENTLY_VIEWED_IDS = ["d1", "p1", "c1", "b2", "n1"];
