/**
 * Synthetic design data for the Cards module (ADR-0006). Every value is fake: test-range card
 * numbers, example banks, example people. Delete by Phase 21.
 */
import type { CardNetwork, PaymentCardTone } from "@/design-system/primitives";

export type CardKind = "debit" | "credit";
export type CardNetworkName = CardNetwork | "maestro";

/** Design "today" so relative dates stay stable. */
export const DESIGN_TODAY = "2026-11-26";

export interface LinkedAccountRef {
  id: string;
  label: string;
  last4: string;
}

interface BaseCard {
  id: string;
  kind: CardKind;
  bankName: string;
  variant: string;
  holder: string;
  number: string;
  expiry: string;
  network: CardNetworkName;
  tone: PaymentCardTone;
  linkedAccount?: LinkedAccountRef;
  favorite: boolean;
  archived: boolean;
  /** CVV is not stored by default. */
  cvv?: string;
  helpline: string;
  notes?: string;
  addedOn: string;
}

export interface DebitCard extends BaseCard {
  kind: "debit";
  limits: { atm: number; pos: number; online: number };
  contactless: boolean;
  international: boolean;
}

export interface Emi {
  id: string;
  label: string;
  principal: number;
  ratePct: number;
  tenureMonths: number;
  monthsLeft: number;
  monthly: number;
}

export interface LedgerEntry {
  id: string;
  date: string;
  kind: "payment" | "charge" | "adjustment";
  amount: number;
  from?: string;
  note?: string;
}

export interface CreditCard extends BaseCard {
  kind: "credit";
  creditLimit: number;
  outstanding: number;
  minimumDue?: number;
  statementDay: number;
  lastStatement: { date: string; amount: number };
  nextStatement: string;
  dueDate: string;
  emis: Emi[];
  ledger: LedgerEntry[];
  snapshots: { label: string; outstanding: number }[];
  rewards: { program: string; points: number; valuePerPoint: number; expiring: number; expiringOn: string };
  annualFee: number;
  feeWaiverSpend: number;
  yearSpend: number;
}

export type VaultCard = DebitCard | CreditCard;

const HELP = "1800 000 0000";

export const DEBIT_CARDS: DebitCard[] = [
  {
    id: "dc-northwind-salary",
    kind: "debit",
    bankName: "Northwind Bank",
    variant: "Salary Platinum",
    holder: "Asha Example",
    number: "4000000000000002",
    expiry: "08/29",
    network: "visa",
    tone: "network",
    linkedAccount: { id: "acc-northwind-sav", label: "Northwind salary account", last4: "4821" },
    favorite: true,
    archived: false,
    helpline: HELP,
    addedOn: "2025-03-12",
    limits: { atm: 50000, pos: 200000, online: 100000 },
    contactless: true,
    international: false,
  },
  {
    id: "dc-example-savings",
    kind: "debit",
    bankName: "Example Bank",
    variant: "Classic",
    holder: "Asha Example",
    number: "6080000000000001",
    expiry: "02/28",
    network: "rupay",
    tone: "network",
    linkedAccount: { id: "acc-example-sal", label: "Example Bank savings", last4: "0917" },
    favorite: false,
    archived: false,
    cvv: "123",
    helpline: "1800 111 2222",
    addedOn: "2024-07-01",
    limits: { atm: 25000, pos: 100000, online: 50000 },
    contactless: true,
    international: false,
  },
  {
    id: "dc-contoso-joint",
    kind: "debit",
    bankName: "Contoso Bank",
    variant: "World",
    holder: "Ravi Example",
    number: "5555555555554444",
    expiry: "11/27",
    network: "mastercard",
    tone: "network",
    linkedAccount: { id: "acc-contoso-cur", label: "Contoso joint account", last4: "3306" },
    favorite: false,
    archived: false,
    helpline: "1800 333 4444",
    addedOn: "2023-11-20",
    limits: { atm: 40000, pos: 150000, online: 75000 },
    contactless: false,
    international: true,
  },
  {
    id: "dc-fabrikam-travel",
    kind: "debit",
    bankName: "Fabrikam Bank",
    variant: "Forex",
    holder: "Asha Example",
    number: "6759000000000005",
    expiry: "05/30",
    network: "maestro",
    tone: "ink",
    favorite: false,
    archived: false,
    helpline: "1800 555 6666",
    notes: "Loaded before trips only.",
    addedOn: "2026-01-05",
    limits: { atm: 30000, pos: 100000, online: 0 },
    contactless: true,
    international: true,
  },
  {
    id: "dc-tailspin-old",
    kind: "debit",
    bankName: "Tailspin Bank",
    variant: "Classic",
    holder: "Asha Example",
    number: "4111111111111111",
    expiry: "03/25",
    network: "visa",
    tone: "paper",
    favorite: false,
    archived: true,
    helpline: "1800 777 8888",
    addedOn: "2020-02-14",
    limits: { atm: 20000, pos: 50000, online: 20000 },
    contactless: false,
    international: false,
  },
];

function snapshots(values: number[]) {
  const months = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];
  return values.map((outstanding, i) => ({ label: months[i] ?? `M${i}`, outstanding }));
}

export const CREDIT_CARDS: CreditCard[] = [
  {
    id: "cc-northwind-signature",
    kind: "credit",
    bankName: "Northwind Bank",
    variant: "Signature",
    holder: "Asha Example",
    number: "4242424242424242",
    expiry: "06/30",
    network: "visa",
    tone: "network",
    favorite: true,
    archived: false,
    helpline: HELP,
    addedOn: "2024-05-02",
    creditLimit: 300000,
    outstanding: 84250.5,
    minimumDue: 4215,
    statementDay: 12,
    lastStatement: { date: "2026-11-12", amount: 84250.5 },
    nextStatement: "2026-12-12",
    dueDate: "2026-12-02",
    emis: [
      { id: "emi-1", label: "Laptop", principal: 96000, ratePct: 14, tenureMonths: 12, monthsLeft: 7, monthly: 8620 },
      { id: "emi-2", label: "Washing machine", principal: 36000, ratePct: 0, tenureMonths: 6, monthsLeft: 2, monthly: 6000 },
    ],
    ledger: [
      { id: "l1", date: "2026-11-20", kind: "payment", amount: 25000, from: "Northwind salary ••4821", note: "Part payment" },
      { id: "l2", date: "2026-11-12", kind: "charge", amount: 42100, note: "Statement charges" },
      { id: "l3", date: "2026-11-01", kind: "payment", amount: 61800, from: "Northwind salary ••4821" },
      { id: "l4", date: "2026-10-12", kind: "charge", amount: 61800, note: "Statement charges" },
      { id: "l5", date: "2026-10-03", kind: "adjustment", amount: -499, note: "Fee reversal" },
      { id: "l6", date: "2026-09-28", kind: "payment", amount: 55200, from: "Example Bank savings ••0917" },
    ],
    snapshots: snapshots([48000, 61500, 55200, 71800, 61800, 84250.5]),
    rewards: { program: "Northwind Miles", points: 18420, valuePerPoint: 0.25, expiring: 1200, expiringOn: "2026-12-31" },
    annualFee: 2500,
    feeWaiverSpend: 300000,
    yearSpend: 212000,
  },
  {
    id: "cc-example-rewards",
    kind: "credit",
    bankName: "Example Bank",
    variant: "Rewards",
    holder: "Asha Example",
    number: "5200828282828210",
    expiry: "09/28",
    network: "mastercard",
    tone: "network",
    favorite: false,
    archived: false,
    cvv: "321",
    helpline: "1800 111 2222",
    addedOn: "2023-09-18",
    creditLimit: 150000,
    outstanding: 118900,
    minimumDue: 5945,
    statementDay: 3,
    lastStatement: { date: "2026-11-03", amount: 118900 },
    nextStatement: "2026-12-03",
    dueDate: "2026-11-23",
    emis: [{ id: "emi-3", label: "Phone", principal: 72000, ratePct: 15, tenureMonths: 18, monthsLeft: 11, monthly: 4370 }],
    ledger: [
      { id: "l7", date: "2026-11-03", kind: "charge", amount: 58400, note: "Statement charges" },
      { id: "l8", date: "2026-10-21", kind: "payment", amount: 40000, from: "Example Bank savings ••0917" },
      { id: "l9", date: "2026-10-03", kind: "charge", amount: 64100, note: "Statement charges" },
    ],
    snapshots: snapshots([62000, 70400, 88100, 94600, 100500, 118900]),
    rewards: { program: "Example Points", points: 6240, valuePerPoint: 0.2, expiring: 0, expiringOn: "2027-03-31" },
    annualFee: 999,
    feeWaiverSpend: 100000,
    yearSpend: 164000,
  },
  {
    id: "cc-contoso-amex",
    kind: "credit",
    bankName: "Contoso Bank",
    variant: "Platinum Travel",
    holder: "Asha Example",
    number: "378282246310005",
    expiry: "01/29",
    network: "amex",
    tone: "network",
    favorite: false,
    archived: false,
    helpline: "1800 333 4444",
    addedOn: "2025-01-10",
    creditLimit: 500000,
    outstanding: 23600,
    statementDay: 22,
    lastStatement: { date: "2026-11-22", amount: 23600 },
    nextStatement: "2026-12-22",
    dueDate: "2026-12-12",
    emis: [],
    ledger: [
      { id: "l10", date: "2026-11-22", kind: "charge", amount: 23600, note: "Statement charges" },
      { id: "l11", date: "2026-11-08", kind: "payment", amount: 51200, from: "Contoso joint ••3306" },
    ],
    snapshots: snapshots([12000, 40500, 18300, 26900, 51200, 23600]),
    rewards: { program: "Contoso Membership Points", points: 42900, valuePerPoint: 0.5, expiring: 5000, expiringOn: "2027-01-31" },
    annualFee: 10000,
    feeWaiverSpend: 1000000,
    yearSpend: 380000,
  },
  {
    id: "cc-fabrikam-rupay",
    kind: "credit",
    bankName: "Fabrikam Bank",
    variant: "Select",
    holder: "Asha Example",
    number: "6521000000000004",
    expiry: "04/31",
    network: "rupay",
    tone: "network",
    favorite: false,
    archived: false,
    helpline: "1800 555 6666",
    addedOn: "2026-04-01",
    creditLimit: 80000,
    outstanding: 0,
    statementDay: 28,
    lastStatement: { date: "2026-10-28", amount: 0 },
    nextStatement: "2026-11-28",
    dueDate: "2026-12-18",
    emis: [],
    ledger: [],
    snapshots: snapshots([0, 4200, 0, 1800, 0, 0]),
    rewards: { program: "Fabrikam Cashback", points: 340, valuePerPoint: 1, expiring: 0, expiringOn: "2027-04-01" },
    annualFee: 0,
    feeWaiverSpend: 0,
    yearSpend: 6000,
  },
  {
    id: "cc-tailspin-discover",
    kind: "credit",
    bankName: "Tailspin Bank",
    variant: "It",
    holder: "Asha Example",
    number: "6011111111111117",
    expiry: "07/27",
    network: "discover",
    tone: "network",
    favorite: false,
    archived: true,
    helpline: "1800 777 8888",
    addedOn: "2019-06-11",
    creditLimit: 60000,
    outstanding: 0,
    statementDay: 15,
    lastStatement: { date: "2025-12-15", amount: 0 },
    nextStatement: "2026-12-15",
    dueDate: "2027-01-04",
    emis: [],
    ledger: [],
    snapshots: snapshots([0, 0, 0, 0, 0, 0]),
    rewards: { program: "Tailspin Rewards", points: 0, valuePerPoint: 0.25, expiring: 0, expiringOn: "2027-01-01" },
    annualFee: 0,
    feeWaiverSpend: 0,
    yearSpend: 0,
  },
];

export const ALL_CARDS: VaultCard[] = [...DEBIT_CARDS, ...CREDIT_CARDS];

/** Accounts a card can be linked to (names only; the Banks module owns the real records). */
export const LINKABLE_ACCOUNTS: LinkedAccountRef[] = [
  { id: "acc-northwind-sav", label: "Northwind salary account", last4: "4821" },
  { id: "acc-example-sal", label: "Example Bank savings", last4: "0917" },
  { id: "acc-contoso-cur", label: "Contoso joint account", last4: "3306" },
];

export function findCard(id: string): VaultCard | undefined {
  return ALL_CARDS.find((c) => c.id === id);
}
