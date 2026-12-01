export type SmsMessage = { address: string; body: string; date: number };

export type SmsPage = { messages: SmsMessage[]; hasMore: boolean; next: number };

export type SmsPermission = "granted" | "prompt" | "denied";

export type SmsReader = {
  checkPermission(): Promise<SmsPermission>;
  requestPermission(): Promise<SmsPermission>;
  openSettings(): Promise<void>;
  read(range: { since: number; until: number; limit: number }): Promise<SmsPage>;
};

export type SmsDirection = "debit" | "credit";

export type SmsTargetKind = "account" | "credit-card" | "debit-card" | "card";

export type SmsDraft = {
  kind: SmsTargetKind;
  tail: string;
  direction?: SmsDirection;
  amount?: number;
  merchant?: string;
  balance?: number;
  outstanding?: number;
  availableLimit?: number;
  asOfDate?: boolean;
};

export type ParsedSms = Omit<SmsDraft, "asOfDate"> & {
  issuer: string;
  at: number;
  reference?: string;
  counterparty?: string;
};

export type SmsParser = { issuer: string; parse(text: string): SmsDraft | null };

export type SmsTarget = { type: "bank" | "card"; id: string };

export type SmsRecord = {
  fingerprint: string;
  target: SmsTarget;
  at: number;
  direction?: SmsDirection;
  amount?: number;
  balance?: number;
  outstanding?: number;
  available?: number;
  reference?: string;
  counterparty?: string;
  transferId?: string;
};

export type SmsAnchor = { amount: number; at: number };

export type SmsDerived = { amount: number; at: number; anchor: SmsAnchor };

export type SmsState = {
  v: 1;
  startedAt: number;
  cursor?: number;
  lastSyncAt?: number;
  processed: number;
  updates: number;
  seen: Record<string, number>;
  records: SmsRecord[];
  derived: Record<string, SmsDerived>;
};
