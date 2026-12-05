/** Synthetic bank-account data for the design-first build (ADR-0006). Not real accounts. */
import type { ChartDatum } from "@/design-system/primitives";
import type { CardNetwork } from "@/design-system/primitives";

export type AccountType = "Savings" | "Current" | "Salary" | "NRE" | "NRO";

export interface LinkedCard {
  id: string;
  network: CardNetwork;
  last4: string;
  kind: "Debit" | "Credit";
  expiry: string;
}

export interface Deposit {
  id: string;
  kind: "Fixed deposit" | "Recurring deposit";
  principal: number;
  ratePct: number;
  opened: string;
  maturity: string;
  maturityAmount: number;
}

export interface BankAccount {
  id: string;
  bank: string;
  nickname: string;
  type: AccountType;
  holder: string;
  accountNumber: string;
  ifsc: string;
  branch: string;
  nominee: string | null;
  currency: string;
  balance: number;
  /** Where the balance came from: always manual entry in this product. */
  source: "Entered manually" | "Imported from statement";
  updatedDaysAgo: number;
  linkedCards: LinkedCard[];
  history: ChartDatum[];
  deposits: Deposit[];
  closed?: boolean;
}

const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

function history(start: number, steps: number[]): ChartDatum[] {
  let v = start;
  return MONTHS.map((label, i) => {
    v = Math.max(0, v + (steps[i % steps.length] ?? 0));
    return { label, value: Math.round(v) };
  });
}

export const BANK_ACCOUNTS: BankAccount[] = [
  {
    id: "acc-northwind-sav",
    bank: "Northwind Bank",
    nickname: "Everyday savings",
    type: "Savings",
    holder: "Asha Example",
    accountNumber: "50100012345678",
    ifsc: "NWBK0001234",
    branch: "Indiranagar, Bengaluru",
    nominee: "Ravi Example (spouse)",
    currency: "INR",
    balance: 248_315.4,
    source: "Entered manually",
    updatedDaysAgo: 3,
    linkedCards: [
      { id: "lc-1", network: "visa", last4: "0002", kind: "Debit", expiry: "08/29" },
      { id: "lc-2", network: "rupay", last4: "4417", kind: "Credit", expiry: "02/28" },
    ],
    history: history(182_000, [9_200, -4_100, 12_500, -6_800, 7_300, 3_100]),
    deposits: [
      {
        id: "fd-1",
        kind: "Fixed deposit",
        principal: 300_000,
        ratePct: 7.1,
        opened: "12 Mar 2025",
        maturity: "12 Mar 2027",
        maturityAmount: 344_120,
      },
      {
        id: "rd-1",
        kind: "Recurring deposit",
        principal: 5_000,
        ratePct: 6.8,
        opened: "01 Jun 2026",
        maturity: "01 Jun 2028",
        maturityAmount: 128_650,
      },
    ],
  },
  {
    id: "acc-example-sal",
    bank: "Example Bank",
    nickname: "Salary",
    type: "Salary",
    holder: "Asha Example",
    accountNumber: "002301556677",
    ifsc: "EXMP0000231",
    branch: "Koramangala, Bengaluru",
    nominee: "Ravi Example (spouse)",
    currency: "INR",
    balance: 91_204,
    source: "Entered manually",
    updatedDaysAgo: 1,
    linkedCards: [{ id: "lc-3", network: "mastercard", last4: "5100", kind: "Debit", expiry: "11/27" }],
    history: history(64_000, [41_000, -38_500, 40_200, -36_900, 39_800, -35_400]),
    deposits: [],
  },
  {
    id: "acc-contoso-cur",
    bank: "Contoso Co-operative Bank",
    nickname: "Studio current account",
    type: "Current",
    holder: "Asha Example Studio",
    accountNumber: "11220099887766",
    ifsc: "CNTS0009876",
    branch: "Fort, Mumbai",
    nominee: null,
    currency: "INR",
    balance: 1_420_880.75,
    source: "Imported from statement",
    updatedDaysAgo: 12,
    linkedCards: [{ id: "lc-4", network: "visa", last4: "1881", kind: "Debit", expiry: "05/28" }],
    history: history(1_100_000, [85_000, -42_000, 120_000, -60_000, 18_000, -9_000]),
    deposits: [
      {
        id: "fd-2",
        kind: "Fixed deposit",
        principal: 500_000,
        ratePct: 7.25,
        opened: "04 Jan 2026",
        maturity: "04 Jan 2027",
        maturityAmount: 536_250,
      },
    ],
  },
  {
    id: "acc-fabrikam-nre",
    bank: "Fabrikam Bank",
    nickname: "NRE remittances",
    type: "NRE",
    holder: "Asha Example",
    accountNumber: "770011223344",
    ifsc: "FBKM0004521",
    branch: "MG Road, Pune",
    nominee: "Meera Example (mother)",
    currency: "INR",
    balance: 612_500,
    source: "Entered manually",
    updatedDaysAgo: 34,
    linkedCards: [],
    history: history(520_000, [15_000, 0, 22_000, -8_000, 6_000, 0]),
    deposits: [],
  },
  {
    id: "acc-woodgrove-sav",
    bank: "Woodgrove Bank",
    nickname: "Emergency fund",
    type: "Savings",
    holder: "Asha Example",
    accountNumber: "3344556677889",
    ifsc: "WDGV0000777",
    branch: "Anna Nagar, Chennai",
    nominee: "Ravi Example (spouse)",
    currency: "INR",
    balance: 400_000,
    source: "Entered manually",
    updatedDaysAgo: 61,
    linkedCards: [],
    history: history(340_000, [10_000, 0, 10_000, 0, 10_000, 0]),
    deposits: [],
  },
  {
    id: "acc-tailspin-joint",
    bank: "Tailspin Bank",
    nickname: "Household (joint)",
    type: "Savings",
    holder: "Asha Example & Ravi Example",
    accountNumber: "6012340098761",
    ifsc: "TLSP0002020",
    branch: "Salt Lake, Kolkata",
    nominee: "Kiran Example (child)",
    currency: "INR",
    balance: 57_940.2,
    source: "Entered manually",
    updatedDaysAgo: 6,
    linkedCards: [{ id: "lc-5", network: "rupay", last4: "6070", kind: "Debit", expiry: "09/30" }],
    history: history(72_000, [-4_000, 6_000, -9_000, 3_000, -2_000, 1_500]),
    deposits: [],
  },
  {
    id: "acc-litware-nro",
    bank: "Litware Bank",
    nickname: "Rental income",
    type: "NRO",
    holder: "Asha Example",
    accountNumber: "902200114455",
    ifsc: "LTWR0000318",
    branch: "Banjara Hills, Hyderabad",
    nominee: null,
    currency: "INR",
    balance: 183_660,
    source: "Entered manually",
    updatedDaysAgo: 18,
    linkedCards: [],
    history: history(110_000, [24_000, -11_000, 24_000, -12_000, 24_000, -13_000]),
    deposits: [],
  },
  {
    id: "acc-adatum-old",
    bank: "Adatum Bank",
    nickname: "Student account",
    type: "Savings",
    holder: "Asha Example",
    accountNumber: "100200300400",
    ifsc: "ADTM0000101",
    branch: "Civil Lines, Jaipur",
    nominee: null,
    currency: "INR",
    balance: 0,
    source: "Entered manually",
    updatedDaysAgo: 410,
    linkedCards: [],
    history: history(2_400, [-200, -200, -200, -200, -200, -200]),
    deposits: [],
    closed: true,
  },
];

export function findAccount(id: string): BankAccount | undefined {
  return BANK_ACCOUNTS.find((a) => a.id === id);
}

export function updatedLabel(days: number): string {
  if (days === 0) return "updated today";
  if (days === 1) return "updated yesterday";
  if (days < 45) return `updated ${days} days ago`;
  const months = Math.round(days / 30);
  return months < 12 ? `updated ${months} months ago` : "updated over a year ago";
}

export const ACCOUNT_TYPES: AccountType[] = ["Savings", "Current", "Salary", "NRE", "NRO"];
