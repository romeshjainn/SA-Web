/** Synthetic investment data for the Money screen. Values only, no transactions. All values are fake. */

export type InvestmentType = "mutual-fund" | "stock" | "etf" | "bond" | "fd" | "gold" | "other" | "custom";

export const INVESTMENT_TYPES: { id: InvestmentType; label: string; singular: string }[] = [
  { id: "mutual-fund", label: "Mutual funds", singular: "Mutual fund" },
  { id: "stock", label: "Stocks", singular: "Stock" },
  { id: "etf", label: "ETFs", singular: "ETF" },
  { id: "bond", label: "Bonds", singular: "Bond" },
  { id: "fd", label: "Fixed deposits", singular: "Fixed deposit" },
  { id: "gold", label: "Gold", singular: "Gold" },
  { id: "other", label: "Other assets", singular: "Other asset" },
  { id: "custom", label: "Custom types", singular: "Custom" },
];

export interface Holding {
  id: string;
  name: string;
  type: InvestmentType;
  /** For custom types, the user's own type name. */
  customType?: string;
  broker: string;
  /** What you put in. */
  invested: number;
  /** What it is worth now, as you last entered it. */
  current: number;
  /** ISO date the current value was entered. */
  valuedOn: string;
  includeInNetWorth: boolean;
  favorite?: boolean;
  notes?: string;
}

export const HOLDINGS: Holding[] = [
  {
    id: "inv-01",
    name: "Example Flexi Cap Fund – Direct Growth",
    type: "mutual-fund",
    broker: "Northwind Securities",
    invested: 180_000,
    current: 214_620,
    valuedOn: "2026-11-20",
    includeInNetWorth: true,
    favorite: true,
  },
  {
    id: "inv-02",
    name: "Sample Nifty 50 Index Fund",
    type: "mutual-fund",
    broker: "Northwind Securities",
    invested: 150_000,
    current: 171_880,
    valuedOn: "2026-11-20",
    includeInNetWorth: true,
  },
  {
    id: "inv-03",
    name: "Demo Short Duration Debt Fund",
    type: "mutual-fund",
    broker: "Example Bank Investments",
    invested: 100_000,
    current: 106_450,
    valuedOn: "2026-11-01",
    includeInNetWorth: true,
  },
  {
    id: "inv-04",
    name: "Contoso Industries",
    type: "stock",
    broker: "Northwind Securities",
    invested: 92_400,
    current: 104_880,
    valuedOn: "2026-11-24",
    includeInNetWorth: true,
    favorite: true,
  },
  {
    id: "inv-05",
    name: "Fabrikam Software",
    type: "stock",
    broker: "Northwind Securities",
    invested: 44_400,
    current: 39_150,
    valuedOn: "2026-11-24",
    includeInNetWorth: true,
  },
  {
    id: "inv-06",
    name: "Tailspin Power",
    type: "stock",
    broker: "Example Bank Investments",
    invested: 25_440,
    current: 31_320,
    valuedOn: "2026-11-24",
    includeInNetWorth: true,
  },
  {
    id: "inv-07",
    name: "Sample Gold ETF",
    type: "etf",
    broker: "Northwind Securities",
    invested: 52_560,
    current: 63_990,
    valuedOn: "2026-11-24",
    includeInNetWorth: true,
  },
  {
    id: "inv-08",
    name: "Example Govt. Bond 2033",
    type: "bond",
    broker: "Example Bank Investments",
    invested: 101_200,
    current: 102_900,
    valuedOn: "2026-10-31",
    includeInNetWorth: true,
  },
  {
    id: "inv-09",
    name: "Northwind Bank FD",
    type: "fd",
    broker: "Northwind Bank",
    invested: 200_000,
    current: 214_870,
    valuedOn: "2026-11-26",
    includeInNetWorth: true,
    notes: "Auto-renew is off. Maturity goes to the savings account.",
  },
  {
    id: "inv-10",
    name: "Example Bank Tax-Saver FD",
    type: "fd",
    broker: "Example Bank",
    invested: 150_000,
    current: 171_300,
    valuedOn: "2026-11-26",
    includeInNetWorth: true,
  },
  {
    id: "inv-11",
    name: "Gold coins (home locker)",
    type: "gold",
    broker: "Self-held",
    invested: 118_000,
    current: 151_200,
    valuedOn: "2026-11-15",
    includeInNetWorth: true,
  },
  {
    id: "inv-12",
    name: "Public Provident Fund",
    type: "custom",
    customType: "Provident fund",
    broker: "Example Bank",
    invested: 420_000,
    current: 538_600,
    valuedOn: "2026-04-01",
    includeInNetWorth: true,
    notes: "Locked until 2034. Valuation from the yearly passbook entry.",
  },
  {
    id: "inv-13",
    name: "Employee Provident Fund",
    type: "custom",
    customType: "Provident fund",
    broker: "Employer (Example Corp)",
    invested: 610_000,
    current: 702_300,
    valuedOn: "2026-10-31",
    includeInNetWorth: true,
  },
  {
    id: "inv-14",
    name: "Plot, Example Nagar",
    type: "other",
    broker: "Self-held",
    invested: 1_800_000,
    current: 2_250_000,
    valuedOn: "2026-06-30",
    includeInNetWorth: false,
    notes: "Excluded from net worth until the registration is complete.",
  },
  {
    id: "inv-15",
    name: "Bitcoin (synthetic wallet)",
    type: "other",
    broker: "Example Exchange",
    invested: 60_000,
    current: 71_400,
    valuedOn: "2026-11-22",
    includeInNetWorth: true,
  },
];

export const BROKERS = ["Northwind Securities", "Example Bank Investments", "Northwind Bank", "Example Bank", "Example Exchange", "Self-held"];

export function typeLabel(h: Pick<Holding, "type" | "customType">): string {
  if (h.type === "custom" && h.customType) return h.customType;
  return INVESTMENT_TYPES.find((t) => t.id === h.type)?.singular ?? "Investment";
}
