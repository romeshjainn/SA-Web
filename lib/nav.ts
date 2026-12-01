import {
  Car,
  Contact,
  CreditCard,
  FileText,
  IndianRupee,
  KeyRound,
  Landmark,
  LayoutGrid,
  NotebookPen,
  Settings,
  Share2,
  Wallet,
  WalletCards,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  tint: string;
  addLabel?: string;
};

export type NavGroup = {
  label: string;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/", icon: LayoutGrid, tint: "text-primary" }],
  },
  {
    label: "Records",
    items: [
      { label: "Documents", href: "/documents", icon: FileText, tint: "text-cat-document", addLabel: "Add document" },
      { label: "Vehicle", href: "/vehicle", icon: Car, tint: "text-cat-vehicle", addLabel: "Add vehicle" },
      { label: "Shared Documents", href: "/shared", icon: Share2, tint: "text-cat-identity" },
      { label: "Notes", href: "/notes", icon: NotebookPen, tint: "text-cat-note", addLabel: "Add note" },
    ],
  },
  {
    label: "Finance",
    items: [
      { label: "Total Money", href: "/money", icon: IndianRupee, tint: "text-cat-bank" },
      { label: "Bank Accounts", href: "/bank-accounts", icon: Landmark, tint: "text-cat-bank", addLabel: "Add bank account" },
      { label: "Debit Cards", href: "/debit-cards", icon: WalletCards, tint: "text-cat-card", addLabel: "Add debit card" },
      { label: "Credit Cards", href: "/credit-cards", icon: CreditCard, tint: "text-cat-card", addLabel: "Add credit card" },
      {
        label: "Investments / Wallets",
        href: "/investments-wallets",
        icon: Wallet,
        tint: "text-cat-contact",
        addLabel: "Add wallet, cash or investment",
      },
    ],
  },
  {
    label: "Access",
    items: [
      { label: "Passwords", href: "/passwords", icon: KeyRound, tint: "text-cat-password", addLabel: "Add password" },
      { label: "Emails & Mobile", href: "/emails-mobile", icon: Contact, tint: "text-cat-contact", addLabel: "Add email or mobile" },
    ],
  },
];

export const settingsItem: NavItem = { label: "Settings", href: "/settings", icon: Settings, tint: "text-primary" };

export const allNavItems: NavItem[] = [...navGroups.flatMap((group) => group.items), settingsItem];

export const moduleNavItems: NavItem[] = navGroups.slice(1).flatMap((group) => group.items);

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function getNavItem(pathname: string) {
  return allNavItems.find((item) => isActivePath(pathname, item.href));
}

export function navItemByHref(href: string) {
  const item = allNavItems.find((entry) => entry.href === href);
  if (!item) throw new Error(`Unknown nav item: ${href}`);
  return item;
}
