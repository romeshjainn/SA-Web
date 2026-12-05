/*
 * Synthetic design data for Settings → Sharing, Backup, Sync and States (design-first, ADR-0006).
 * Every value is fake. Nothing here is read from or written to storage.
 */

export type ContactStatus = "active" | "invited" | "waiting" | "granted";

export interface TrustedContact {
  id: string;
  name: string;
  email: string;
  relation: string;
  status: ContactStatus;
  waitDays: number;
  scope: string;
  addedOn: string;
  /** Only set when an access request is counting down. */
  requestEndsOn?: string;
}

export const trustedContacts: TrustedContact[] = [
  { id: "tc1", name: "Asha Example", email: "asha@example.com", relation: "Spouse", status: "active", waitDays: 2, scope: "Everything except passwords", addedOn: "12 Mar 2026" },
  { id: "tc2", name: "Ravi Sample", email: "ravi.sample@example.com", relation: "Brother", status: "waiting", waitDays: 7, scope: "Insurance, banking, documents", addedOn: "04 Jun 2026", requestEndsOn: "29 Nov 2026" },
  { id: "tc3", name: "Meera Placeholder", email: "meera@example.com", relation: "Family lawyer", status: "invited", waitDays: 14, scope: "Documents only", addedOn: "20 Nov 2026" },
];

export const waitPeriodOptions = [
  { value: "1", label: "1 day" },
  { value: "2", label: "2 days" },
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
];

export type ShareStatus = "active" | "expired" | "revoked";

export interface SharedItem {
  id: string;
  title: string;
  kind: string;
  fields: string;
  createdOn: string;
  expires: string;
  views: number;
  viewLimit: number;
  status: ShareStatus;
  passphrase: boolean;
}

export const sharedItems: SharedItem[] = [
  { id: "sh1", title: "Home Wi-Fi", kind: "Password", fields: "Network name, password", createdOn: "26 Nov 2026, 09:12", expires: "in 11 h", views: 1, viewLimit: 3, status: "active", passphrase: true },
  { id: "sh2", title: "Car insurance policy", kind: "Insurance", fields: "Policy number, insurer, renewal date", createdOn: "25 Nov 2026, 18:40", expires: "in 2 h", views: 0, viewLimit: 1, status: "active", passphrase: false },
  { id: "sh3", title: "Northwind Bank — joint account", kind: "Bank account", fields: "IFSC, branch", createdOn: "24 Nov 2026, 10:05", expires: "Expired 24 Nov", views: 2, viewLimit: 2, status: "expired", passphrase: true },
  { id: "sh4", title: "Rental agreement", kind: "Document", fields: "Attachment (PDF, 1.2 MB)", createdOn: "21 Nov 2026, 16:22", expires: "Revoked 21 Nov", views: 0, viewLimit: 5, status: "revoked", passphrase: false },
  { id: "sh5", title: "Streaming account", kind: "Password", fields: "Username, password", createdOn: "18 Nov 2026, 21:03", expires: "Expired 19 Nov", views: 1, viewLimit: 1, status: "expired", passphrase: false },
];

export interface BackupScope {
  id: string;
  label: string;
  count: number;
  size: string;
}

export const backupScopes: BackupScope[] = [
  { id: "passwords", label: "Passwords", count: 142, size: "0.4 MB" },
  { id: "cards", label: "Cards and bank accounts", count: 18, size: "0.1 MB" },
  { id: "documents", label: "Identity documents", count: 9, size: "0.1 MB" },
  { id: "attachments", label: "Attachments", count: 37, size: "48.6 MB" },
  { id: "finance", label: "Expenses and investments", count: 612, size: "1.3 MB" },
  { id: "notes", label: "Secure notes", count: 24, size: "0.1 MB" },
  { id: "vehicles", label: "Vehicles and insurance", count: 7, size: "0.1 MB" },
];

export interface BackupRecord {
  id: string;
  date: string;
  scope: string;
  size: string;
  verified: boolean;
  where: string;
}

export const backupHistory: BackupRecord[] = [
  { id: "b1", date: "02 Nov 2026, 22:14", scope: "Full vault", size: "50.7 MB", verified: true, where: "Downloaded file" },
  { id: "b2", date: "05 Oct 2026, 21:48", scope: "Full vault", size: "47.9 MB", verified: true, where: "Downloaded file" },
  { id: "b3", date: "11 Sep 2026, 08:02", scope: "Passwords, cards", size: "0.5 MB", verified: false, where: "Downloaded file" },
];

export const lastBackupDaysAgo = 24;

export interface RestorePreviewRow {
  label: string;
  inFile: number;
  newItems: number;
  conflicts: number;
}

export const restoreFile = {
  name: "personal-vault-2026-11-02.pvbackup",
  size: "50.7 MB",
  created: "02 Nov 2026, 22:14",
  formatVersion: "v1",
  integrity: "Manifest and every chunk verified",
};

export const restorePreview: RestorePreviewRow[] = [
  { label: "Passwords", inFile: 139, newItems: 3, conflicts: 2 },
  { label: "Cards and bank accounts", inFile: 18, newItems: 0, conflicts: 1 },
  { label: "Identity documents", inFile: 9, newItems: 0, conflicts: 0 },
  { label: "Attachments", inFile: 35, newItems: 1, conflicts: 0 },
  { label: "Expenses and investments", inFile: 598, newItems: 14, conflicts: 0 },
  { label: "Secure notes", inFile: 22, newItems: 0, conflicts: 1 },
];

export interface SyncDevice {
  id: string;
  name: string;
  lastSeen: string;
  current: boolean;
}

export const syncSummary = {
  lastSynced: "Today, 09:41",
  pending: 3,
  pushedToday: 18,
  pulledToday: 6,
};

export const pendingChanges = [
  { id: "p1", title: "Electricity bill — November", module: "Expenses", action: "Edited", at: "09:52" },
  { id: "p2", title: "Example Bank debit card", module: "Cards", action: "Edited", at: "09:47" },
  { id: "p3", title: "Gym locker code", module: "Notes", action: "Created", at: "09:44" },
];

export const syncDevices: SyncDevice[] = [
  { id: "d1", name: "This browser — Windows laptop", lastSeen: "Now", current: true },
  { id: "d2", name: "Phone — installed app", lastSeen: "Today, 08:15", current: false },
  { id: "d3", name: "Work tablet — browser", lastSeen: "19 Nov 2026", current: false },
];

export interface ConflictField {
  label: string;
  mine: string;
  theirs: string;
  secret?: boolean;
}

export interface SyncConflict {
  id: string;
  title: string;
  module: string;
  mineDevice: string;
  mineAt: string;
  theirsDevice: string;
  theirsAt: string;
  fields: ConflictField[];
}

export const syncConflicts: SyncConflict[] = [
  {
    id: "c1",
    title: "Northwind Bank login",
    module: "Passwords",
    mineDevice: "This browser",
    mineAt: "Today, 09:30",
    theirsDevice: "Phone",
    theirsAt: "Today, 08:12",
    fields: [
      { label: "Username", mine: "asha.example", theirs: "asha.example" },
      { label: "Password", mine: "Kx7-lO0p-Qm2e", theirs: "Tr4il-1Ol-Wn9", secret: true },
      { label: "Website", mine: "northwind.example.com", theirs: "netbanking.northwind.example.com" },
      { label: "Notes", mine: "Changed after bank reminder", theirs: "" },
    ],
  },
  {
    id: "c2",
    title: "Car insurance — KA 01 XX 0000",
    module: "Vehicles",
    mineDevice: "This browser",
    mineAt: "Yesterday, 19:05",
    theirsDevice: "Work tablet",
    theirsAt: "Yesterday, 18:51",
    fields: [
      { label: "Insurer", mine: "Example General Insurance", theirs: "Example General Insurance" },
      { label: "Policy number", mine: "EGI-2026-000421", theirs: "EGI-2026-000421" },
      { label: "Renewal date", mine: "14 Jan 2027", theirs: "14 Feb 2027" },
      { label: "Premium", mine: "₹12,480", theirs: "₹12,840" },
    ],
  },
];

export interface LocalDataRow {
  label: string;
  size: string;
  detail: string;
}

export const localData: LocalDataRow[] = [
  { label: "Encrypted records", size: "3.8 MB", detail: "868 items, readable offline after unlock" },
  { label: "Encrypted attachments", size: "48.6 MB", detail: "37 files cached on this device" },
  { label: "Search index", size: "1.1 MB", detail: "Built locally, encrypted at rest" },
  { label: "App files", size: "6.2 MB", detail: "Code and fonts for offline use" },
];

export const localQuota = { usedMb: 59.7, quotaMb: 2048 };
