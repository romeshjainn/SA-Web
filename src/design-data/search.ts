/** Synthetic cross-module items for the search design (ADR-0006). */

export type ItemType =
  | "passwords"
  | "cards"
  | "banks"
  | "documents"
  | "investments"
  | "notes"
  | "vehicles";

export interface VaultItem {
  id: string;
  type: ItemType;
  title: string;
  subtitle: string;
  href: string;
  favorite: boolean;
  /** Synthetic value a result shortcut can copy (never a secret). */
  copyLabel?: string;
}

export const ITEM_TYPES: { id: ItemType; label: string; icon: string }[] = [
  { id: "passwords", label: "Passwords", icon: "key" },
  { id: "cards", label: "Cards", icon: "card" },
  { id: "banks", label: "Banks", icon: "bank" },
  { id: "documents", label: "Documents", icon: "file" },
  { id: "investments", label: "Investments", icon: "chart" },
  { id: "notes", label: "Notes", icon: "note" },
  { id: "vehicles", label: "Vehicles", icon: "car" },
];

export const VAULT_ITEMS: VaultItem[] = [
  { id: "p1", type: "passwords", title: "Northwind Bank netbanking", subtitle: "asha.example", href: "/passwords", favorite: true, copyLabel: "Username" },
  { id: "p2", type: "passwords", title: "Example Mail", subtitle: "asha@example.com", href: "/passwords", favorite: true, copyLabel: "Username" },
  { id: "p3", type: "passwords", title: "Home Wi-Fi", subtitle: "Network: Example-5G", href: "/passwords", favorite: false, copyLabel: "Network name" },
  { id: "p4", type: "passwords", title: "Example Electricity Board", subtitle: "consumer 000123", href: "/passwords", favorite: false, copyLabel: "Username" },
  { id: "p5", type: "passwords", title: "Contoso Cloud", subtitle: "asha@example.com", href: "/passwords", favorite: false, copyLabel: "Username" },
  { id: "c1", type: "cards", title: "Northwind Platinum", subtitle: "Visa ending 0002", href: "/cards", favorite: true },
  { id: "c2", type: "cards", title: "Example Bank Rewards", subtitle: "Mastercard ending 4444", href: "/cards", favorite: false },
  { id: "c3", type: "cards", title: "Fabrikam Debit", subtitle: "RuPay ending 1111", href: "/cards", favorite: false },
  { id: "b1", type: "banks", title: "Northwind Bank savings", subtitle: "Account ending 7781", href: "/money/banks/acc-northwind-sav", favorite: true, copyLabel: "IFSC" },
  { id: "b2", type: "banks", title: "Example Bank current", subtitle: "Account ending 1204", href: "/money", favorite: false, copyLabel: "IFSC" },
  { id: "d1", type: "documents", title: "Passport", subtitle: "Expires Mar 2031", href: "/documents", favorite: true },
  { id: "d2", type: "documents", title: "Driving licence", subtitle: "Expires Aug 2029", href: "/documents", favorite: false },
  { id: "d3", type: "documents", title: "Home insurance policy", subtitle: "Renews 14 Dec 2026", href: "/documents", favorite: false },
  { id: "d4", type: "documents", title: "Rental agreement", subtitle: "Signed Jan 2026", href: "/documents", favorite: false },
  { id: "i1", type: "investments", title: "Example Index Fund", subtitle: "Mutual fund, SIP monthly", href: "/money", favorite: false },
  { id: "i2", type: "investments", title: "Northwind Fixed Deposit", subtitle: "Matures 2 Feb 2027", href: "/money", favorite: true },
  { id: "n1", type: "notes", title: "Bank locker details", subtitle: "Updated 3 days ago", href: "/notes", favorite: false },
  { id: "n2", type: "notes", title: "Ideas for the home office", subtitle: "Idea", href: "/notes", favorite: false },
  { id: "v1", type: "vehicles", title: "Example Hatchback", subtitle: "Insurance renews 9 Jan 2027", href: "/vehicles", favorite: false },
];

export const RECENT_SEARCHES: string[] = ["passport", "northwind", "wifi", "insurance"];
