/**
 * Synthetic design data for the Passwords module (Phase 06, design-first, ADR-0006).
 * Every value here is fake. Nothing is real, nothing is persisted.
 */

export type CredentialType = "login" | "pin" | "wifi" | "note" | "api-key";

export type Strength = "weak" | "fair" | "strong" | "very-strong";

export type Folder = "Personal" | "Work" | "Finance" | "Home" | "Shopping";

export interface CustomField {
  id: string;
  label: string;
  value: string;
  /** Hidden fields are masked like a password. */
  secret: boolean;
}

export interface PasswordHistoryEntry {
  id: string;
  value: string;
  /** ISO date the value stopped being current. */
  replacedOn: string;
}

export interface ActivityEntry {
  id: string;
  label: string;
  /** ISO date-time. */
  at: string;
}

export interface ServiceGroup {
  id: string;
  name: string;
  /** Display domain; the letter tile is drawn from `name`, never a fetched favicon. */
  domain?: string;
  favorite: boolean;
}

export interface Credential {
  id: string;
  type: CredentialType;
  title: string;
  /** Service group for multiple accounts of the same service. */
  groupId?: string;
  folder: Folder;
  tags: string[];
  favorite: boolean;
  archived: boolean;
  /** Ask for the master password again before revealing. */
  requireReauth: boolean;
  username?: string;
  email?: string;
  phone?: string;
  /** Secret value: password, PIN, Wi-Fi key or API key. Absent for secure notes. */
  secret?: string;
  url?: string;
  strength?: Strength;
  /** Ids of other items that share this secret. */
  reusedWith: string[];
  /** Wi-Fi only. */
  wifi?: { ssid: string; security: "WPA3" | "WPA2" | "WEP" | "Open"; hidden: boolean };
  /** API key only. */
  apiKey?: { service: string; environment: "Production" | "Staging" | "Development"; expiresOn?: string };
  /** PIN only. */
  pinFor?: string;
  notes?: string;
  customFields: CustomField[];
  history: PasswordHistoryEntry[];
  activity: ActivityEntry[];
  createdAt: string;
  updatedAt: string;
  /** When the secret itself last changed. */
  secretChangedAt?: string;
  lastUsedAt?: string;
}

export const CREDENTIAL_TYPE_LABEL: Record<CredentialType, string> = {
  login: "Login",
  pin: "PIN",
  wifi: "Wi-Fi",
  note: "Secure note",
  "api-key": "API key",
};

export const STRENGTH_LABEL: Record<Strength, string> = {
  weak: "Weak",
  fair: "Fair",
  strong: "Strong",
  "very-strong": "Very strong",
};

export const FOLDERS: Folder[] = ["Personal", "Work", "Finance", "Home", "Shopping"];

export const serviceGroups: ServiceGroup[] = [
  { id: "g-google", name: "Google", domain: "accounts.example.com", favorite: true },
  { id: "g-instagram", name: "Instagram", domain: "social.example.com", favorite: false },
  { id: "g-northwind", name: "Northwind Bank", domain: "northwind.example", favorite: true },
  { id: "g-github", name: "GitHub", domain: "code.example.com", favorite: false },
];

const act = (id: string, label: string, at: string): ActivityEntry => ({ id, label, at });

export const credentials: Credential[] = [
  {
    id: "c-google-personal",
    type: "login",
    title: "Google",
    groupId: "g-google",
    folder: "Personal",
    tags: ["email", "primary"],
    favorite: true,
    archived: false,
    requireReauth: false,
    username: "asha.example",
    email: "asha@example.com",
    phone: "+91 90000 00001",
    secret: "Lantern-Quarry-71-Velvet",
    url: "https://accounts.example.com/signin",
    strength: "very-strong",
    reusedWith: [],
    customFields: [{ id: "cf1", label: "Recovery email", value: "asha.backup@example.com", secret: false }],
    history: [
      { id: "h1", value: "Asha2019!", replacedOn: "2025-03-11" },
      { id: "h2", value: "Monsoon#Tea88", replacedOn: "2026-02-04" },
    ],
    activity: [
      act("a1", "Password changed", "2026-02-04T09:12:00"),
      act("a2", "Phone number added", "2025-11-19T18:40:00"),
      act("a3", "Created", "2023-06-02T10:05:00"),
    ],
    createdAt: "2023-06-02T10:05:00",
    updatedAt: "2026-02-04T09:12:00",
    secretChangedAt: "2026-02-04",
    lastUsedAt: "2026-11-25T08:30:00",
  },
  {
    id: "c-google-work",
    type: "login",
    title: "Google",
    groupId: "g-google",
    folder: "Work",
    tags: ["work"],
    favorite: false,
    archived: false,
    requireReauth: false,
    username: "asha@work.example.com",
    email: "asha@work.example.com",
    secret: "summer2024",
    url: "https://accounts.example.com/signin",
    strength: "weak",
    reusedWith: ["c-instagram-food"],
    customFields: [],
    history: [{ id: "h3", value: "spring2023", replacedOn: "2024-05-02" }],
    activity: [act("a4", "Password changed", "2024-05-02T11:00:00"), act("a5", "Created", "2022-01-10T09:00:00")],
    createdAt: "2022-01-10T09:00:00",
    updatedAt: "2024-05-02T11:00:00",
    secretChangedAt: "2024-05-02",
    lastUsedAt: "2026-11-24T10:02:00",
  },
  {
    id: "c-google-family",
    type: "login",
    title: "Google",
    groupId: "g-google",
    folder: "Home",
    tags: ["family"],
    favorite: false,
    archived: false,
    requireReauth: false,
    username: "example.family",
    email: "family@example.com",
    secret: "Orbit-Cashew-Plinth-09",
    url: "https://accounts.example.com/signin",
    strength: "strong",
    reusedWith: [],
    customFields: [],
    history: [],
    activity: [act("a6", "Created", "2025-08-14T20:15:00")],
    createdAt: "2025-08-14T20:15:00",
    updatedAt: "2025-08-14T20:15:00",
    secretChangedAt: "2025-08-14",
    lastUsedAt: "2026-10-02T19:00:00",
  },
  {
    id: "c-instagram-personal",
    type: "login",
    title: "Instagram",
    groupId: "g-instagram",
    folder: "Personal",
    tags: ["social"],
    favorite: false,
    archived: false,
    requireReauth: false,
    username: "asha.example",
    email: "asha@example.com",
    secret: "k7#Pq2!vR9mZ",
    url: "https://social.example.com/login",
    strength: "strong",
    reusedWith: [],
    customFields: [],
    history: [],
    activity: [act("a7", "Created", "2024-09-01T12:00:00")],
    createdAt: "2024-09-01T12:00:00",
    updatedAt: "2024-09-01T12:00:00",
    secretChangedAt: "2024-09-01",
    lastUsedAt: "2026-11-20T21:45:00",
  },
  {
    id: "c-instagram-food",
    type: "login",
    title: "Instagram",
    groupId: "g-instagram",
    folder: "Personal",
    tags: ["social", "side project"],
    favorite: false,
    archived: false,
    requireReauth: false,
    username: "asha.cooks.example",
    email: "asha@example.com",
    secret: "summer2024",
    url: "https://social.example.com/login",
    strength: "weak",
    reusedWith: ["c-google-work"],
    customFields: [],
    history: [],
    activity: [act("a8", "Created", "2024-06-20T08:00:00")],
    createdAt: "2024-06-20T08:00:00",
    updatedAt: "2024-06-20T08:00:00",
    secretChangedAt: "2024-06-20",
    lastUsedAt: "2026-09-14T13:10:00",
  },
  {
    id: "c-northwind-net",
    type: "login",
    title: "Northwind netbanking",
    groupId: "g-northwind",
    folder: "Finance",
    tags: ["bank"],
    favorite: true,
    archived: false,
    requireReauth: true,
    username: "AE10442",
    phone: "+91 90000 00001",
    secret: "Tidal_Mosaic_4410_Brick",
    url: "https://netbanking.northwind.example",
    strength: "very-strong",
    reusedWith: [],
    customFields: [
      { id: "cf2", label: "Customer ID", value: "40001234", secret: false },
      { id: "cf3", label: "Transaction password", value: "Quill-Harbour-28", secret: true },
    ],
    history: [{ id: "h4", value: "Northwind@123", replacedOn: "2025-12-01" }],
    activity: [
      act("a9", "Password changed", "2025-12-01T17:30:00"),
      act("a10", "Custom field added", "2025-04-12T09:20:00"),
      act("a11", "Created", "2021-02-18T10:00:00"),
    ],
    createdAt: "2021-02-18T10:00:00",
    updatedAt: "2025-12-01T17:30:00",
    secretChangedAt: "2025-12-01",
    lastUsedAt: "2026-11-22T11:00:00",
  },
  {
    id: "c-northwind-pin",
    type: "pin",
    title: "Debit card PIN",
    groupId: "g-northwind",
    folder: "Finance",
    tags: ["bank", "card"],
    favorite: false,
    archived: false,
    requireReauth: true,
    secret: "4826",
    pinFor: "Northwind debit card ending 0002",
    strength: "fair",
    reusedWith: [],
    customFields: [],
    history: [],
    activity: [act("a12", "Created", "2023-03-03T15:00:00")],
    createdAt: "2023-03-03T15:00:00",
    updatedAt: "2023-03-03T15:00:00",
    secretChangedAt: "2023-03-03",
  },
  {
    id: "c-github-personal",
    type: "login",
    title: "GitHub",
    groupId: "g-github",
    folder: "Work",
    tags: ["dev"],
    favorite: false,
    archived: false,
    requireReauth: false,
    username: "asha-example",
    email: "asha@example.com",
    secret: "Glacier!Fern?Index:63",
    url: "https://code.example.com/login",
    strength: "very-strong",
    reusedWith: [],
    customFields: [],
    history: [],
    activity: [act("a13", "Created", "2022-10-10T10:10:00")],
    createdAt: "2022-10-10T10:10:00",
    updatedAt: "2022-10-10T10:10:00",
    secretChangedAt: "2022-10-10",
    lastUsedAt: "2026-11-25T16:00:00",
  },
  {
    id: "c-github-token",
    type: "api-key",
    title: "Deploy token",
    groupId: "g-github",
    folder: "Work",
    tags: ["dev", "ci"],
    favorite: false,
    archived: false,
    requireReauth: false,
    secret: "exmpl_tok_9F2c4B7d1E0a6H3k8M5n",
    apiKey: { service: "Example CI", environment: "Production", expiresOn: "2027-01-15" },
    reusedWith: [],
    notes: "Scoped to the release pipeline only. Rotate before expiry.",
    customFields: [{ id: "cf4", label: "Key ID", value: "key_00042", secret: false }],
    history: [],
    activity: [act("a14", "Created", "2026-01-15T14:00:00")],
    createdAt: "2026-01-15T14:00:00",
    updatedAt: "2026-01-15T14:00:00",
    secretChangedAt: "2026-01-15",
  },
  {
    id: "c-home-wifi",
    type: "wifi",
    title: "Home Wi-Fi",
    folder: "Home",
    tags: ["home"],
    favorite: true,
    archived: false,
    requireReauth: false,
    secret: "Mango-Ladder-Window-5",
    wifi: { ssid: "Example-Home-5G", security: "WPA3", hidden: false },
    strength: "strong",
    reusedWith: [],
    customFields: [{ id: "cf5", label: "Router admin page", value: "http://192.168.1.1", secret: false }],
    history: [],
    activity: [act("a15", "Created", "2024-12-24T19:00:00")],
    createdAt: "2024-12-24T19:00:00",
    updatedAt: "2024-12-24T19:00:00",
    secretChangedAt: "2024-12-24",
  },
  {
    id: "c-office-wifi",
    type: "wifi",
    title: "Studio guest Wi-Fi",
    folder: "Work",
    tags: [],
    favorite: false,
    archived: false,
    requireReauth: false,
    secret: "guest1234",
    wifi: { ssid: "Example-Studio-Guest", security: "WPA2", hidden: true },
    strength: "weak",
    reusedWith: [],
    customFields: [],
    history: [],
    activity: [act("a16", "Created", "2023-07-07T09:00:00")],
    createdAt: "2023-07-07T09:00:00",
    updatedAt: "2023-07-07T09:00:00",
    secretChangedAt: "2023-07-07",
  },
  {
    id: "c-note-locker",
    type: "note",
    title: "Locker combination and spare keys",
    folder: "Home",
    tags: ["home"],
    favorite: false,
    archived: false,
    requireReauth: true,
    reusedWith: [],
    notes:
      "Locker: 3 turns right to 18, left to 42, right to 07.\nSpare house key is with the building office, envelope marked 'A. Example'.",
    customFields: [],
    history: [],
    activity: [act("a17", "Note edited", "2026-06-01T08:00:00"), act("a18", "Created", "2025-01-01T08:00:00")],
    createdAt: "2025-01-01T08:00:00",
    updatedAt: "2026-06-01T08:00:00",
  },
  {
    id: "c-shop",
    type: "login",
    title: "Example Mart",
    folder: "Shopping",
    tags: ["shopping"],
    favorite: false,
    archived: false,
    requireReauth: false,
    email: "asha@example.com",
    phone: "+91 90000 00001",
    secret: "mart@2021",
    url: "https://shop.example.com",
    strength: "fair",
    reusedWith: [],
    customFields: [],
    history: [],
    activity: [act("a19", "Created", "2021-08-08T08:00:00")],
    createdAt: "2021-08-08T08:00:00",
    updatedAt: "2021-08-08T08:00:00",
    secretChangedAt: "2021-08-08",
    lastUsedAt: "2026-11-01T18:00:00",
  },
  {
    id: "c-electricity",
    type: "login",
    title: "City Power portal",
    folder: "Home",
    tags: ["bills"],
    favorite: false,
    archived: false,
    requireReauth: false,
    username: "CONS-000771",
    secret: "Pebble-Signal-Rust-22",
    url: "https://power.example.org/account",
    strength: "strong",
    reusedWith: [],
    customFields: [{ id: "cf6", label: "Consumer number", value: "000771", secret: false }],
    history: [],
    activity: [act("a20", "Created", "2024-02-02T12:00:00")],
    createdAt: "2024-02-02T12:00:00",
    updatedAt: "2024-02-02T12:00:00",
    secretChangedAt: "2024-02-02",
    lastUsedAt: "2026-11-05T10:00:00",
  },
  {
    id: "c-old-forum",
    type: "login",
    title: "Photography forum",
    folder: "Personal",
    tags: [],
    favorite: false,
    archived: true,
    requireReauth: false,
    username: "asha_lens",
    email: "asha@example.com",
    secret: "lens2018",
    url: "https://forum.example.net",
    strength: "weak",
    reusedWith: [],
    customFields: [],
    history: [],
    activity: [act("a21", "Archived", "2026-03-03T10:00:00"), act("a22", "Created", "2018-04-04T10:00:00")],
    createdAt: "2018-04-04T10:00:00",
    updatedAt: "2026-03-03T10:00:00",
    secretChangedAt: "2018-04-04",
  },
  {
    id: "c-old-isp",
    type: "login",
    title: "Old broadband account",
    folder: "Home",
    tags: ["bills"],
    favorite: false,
    archived: true,
    requireReauth: false,
    username: "BB-22019",
    secret: "Harbor-Kettle-10",
    url: "https://isp.example.org",
    strength: "strong",
    reusedWith: [],
    customFields: [],
    history: [],
    activity: [act("a23", "Archived", "2025-10-10T10:00:00")],
    createdAt: "2020-05-05T10:00:00",
    updatedAt: "2025-10-10T10:00:00",
    secretChangedAt: "2020-05-05",
  },
];

/** Reference "today" for the design, so ages render the same for every reviewer. */
export const DESIGN_TODAY = "2026-11-26";

/**
 * Pre-generated sample output for the generator design. The real generator (Phase 06) uses a CSPRNG
 * with rejection sampling; the design only cycles through these fixed strings.
 */
export const sampleGeneratedPasswords = [
  "vT4#qN9!wLz2@Rk7$mXp8^Hd3&Jc6*Ys",
  "Bn7%Fq2!Zt9@Kw4#Pr8$Lm3^Vx6&Hd1*",
  "mQ8@xR3!pT7#wZ2$kN9^fV4&hL6*cJ5%",
  "Ge5!Wb9#Ty2@Nk7$Qs4^Mz8&Rp3*Lf6%",
];

/** Same strings with ambiguous characters (0 O o 1 l I | `) excluded. */
export const sampleGeneratedNoAmbiguous = [
  "vT4#qN9!wLz2@Rk7$mXp8^Hd3&Jc6*Ys",
  "Bn7%Fq2!Zt9@Kw4#Pr8$Ym3^Vx6&Hd2*",
];

export const sampleGeneratedLetters = [
  "kVqTnRwZbHmXpLdJcYsGfQaNtMeUvBrW",
  "HdPwKzRmTqXnBvLcYgSfJaNeMuWtQkVr",
];

export const sampleGeneratedDigits = ["48261937520486159372640815937264", "90517384629051738462905173846290"];

export const samplePassphrases = [
  ["lantern", "quarry", "velvet", "orbit", "cashew", "plinth", "mosaic", "harbour"],
  ["pebble", "signal", "glacier", "ladder", "window", "tidal", "kettle", "fern"],
];

/** Suggestions for email/phone fields: the saved emails and numbers offered in forms. */
export const savedEmailSuggestions = [
  { value: "asha@example.com", label: "Personal" },
  { value: "asha@work.example.com", label: "Work" },
  { value: "asha.backup@example.com", label: "Recovery" },
];

export const savedPhoneSuggestions = [
  { value: "+91 90000 00001", label: "Personal" },
  { value: "+91 90000 00002", label: "Work" },
];
