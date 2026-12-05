/** Synthetic design data for Notes, Ideas, Archive and Trash (ADR-0006). Delete by Phase 21. */

export const DESIGN_TODAY = "2026-11-26";

export type LinkModule = "documents" | "vehicles" | "banking" | "cards" | "notes" | "investments";

export interface LinkedRecord {
  id: string;
  module: LinkModule;
  title: string;
  subtitle: string;
  href: string;
}

export const LINK_MODULE_LABEL: Record<LinkModule, string> = {
  documents: "Document",
  vehicles: "Vehicle",
  banking: "Bank account",
  cards: "Card",
  notes: "Note",
  investments: "Investment",
};

/** Everything the "Link to…" picker can offer, across modules. */
export const linkableRecords: LinkedRecord[] = [
  { id: "doc-passport", module: "documents", title: "Passport", subtitle: "Asha Example · expires Feb 2027", href: "/documents" },
  { id: "doc-pan", module: "documents", title: "PAN card", subtitle: "Asha Example", href: "/documents" },
  { id: "doc-home-policy", module: "documents", title: "Home insurance policy", subtitle: "Example General Insurance", href: "/documents" },
  { id: "doc-rc", module: "documents", title: "Registration certificate", subtitle: "Example Hatchback", href: "/documents" },
  { id: "veh-hatch", module: "vehicles", title: "Example Hatchback", subtitle: "Car · KA •• •• 0001", href: "/vehicles" },
  { id: "veh-scooter", module: "vehicles", title: "City Scooter", subtitle: "Scooter · KA •• •• 0042", href: "/vehicles" },
  { id: "bank-savings", module: "banking", title: "Northwind Bank savings", subtitle: "Account ending 0002", href: "/money" },
  { id: "bank-joint", module: "banking", title: "Example Bank joint account", subtitle: "Account ending 7781", href: "/money" },
  { id: "card-visa", module: "cards", title: "Example Bank Visa", subtitle: "Card ending 0002", href: "/cards" },
  { id: "inv-mf", module: "investments", title: "Index fund SIP", subtitle: "Example AMC", href: "/money" },
  { id: "note-tax", module: "notes", title: "Tax filing checklist", subtitle: "Note · edited 3 days ago", href: "/notes" },
  { id: "note-trip", module: "notes", title: "Goa trip packing list", subtitle: "Note · edited last week", href: "/notes" },
];

const L = (id: string): LinkedRecord => {
  const found = linkableRecords.find((r) => r.id === id);
  if (!found) throw new Error(`Unknown design link ${id}`);
  return found;
};

export type NoteBlock =
  | { kind: "p"; text: string }
  | { kind: "h"; text: string }
  | { kind: "li"; text: string }
  | { kind: "check"; text: string; done: boolean }
  | { kind: "quote"; text: string };

export interface Note {
  id: string;
  title: string;
  blocks: NoteBlock[];
  tags: string[];
  pinned: boolean;
  updated: string;
  linked: LinkedRecord[];
}

export const notes: Note[] = [
  {
    id: "note-tax",
    title: "Tax filing checklist",
    pinned: true,
    updated: "2026-11-23",
    tags: ["tax", "finance"],
    linked: [L("doc-pan"), L("bank-savings")],
    blocks: [
      { kind: "p", text: "Everything to gather before filing for this assessment year." },
      { kind: "h", text: "Documents" },
      { kind: "check", text: "Form 16 from employer", done: true },
      { kind: "check", text: "Interest certificates from Northwind Bank", done: true },
      { kind: "check", text: "Rent receipts for April to March", done: false },
      { kind: "check", text: "Health insurance premium receipt", done: false },
      { kind: "quote", text: "File before the end of July to avoid the late fee." },
    ],
  },
  {
    id: "note-trip",
    title: "Goa trip packing list",
    pinned: true,
    updated: "2026-11-18",
    tags: ["travel"],
    linked: [L("doc-passport")],
    blocks: [
      { kind: "li", text: "Passport and a printed copy" },
      { kind: "li", text: "Travel insurance summary" },
      { kind: "li", text: "Chargers, adapters and a spare cable" },
      { kind: "p", text: "Check the flight times again on the morning we leave." },
    ],
  },
  {
    id: "note-car",
    title: "Hatchback service questions",
    pinned: false,
    updated: "2026-11-25",
    tags: ["car"],
    linked: [L("veh-hatch")],
    blocks: [
      { kind: "p", text: "Ask the workshop about the brake noise on cold mornings." },
      { kind: "check", text: "Confirm the warranty covers the clutch plate", done: false },
      { kind: "check", text: "Get a written estimate first", done: true },
    ],
  },
  {
    id: "note-wifi",
    title: "Home network setup",
    pinned: false,
    updated: "2026-11-12",
    tags: ["home"],
    linked: [],
    blocks: [
      { kind: "p", text: "Router is in the study. The guest network is separate from the main one." },
      { kind: "li", text: "Restart order: modem, then router, then the mesh points" },
    ],
  },
  {
    id: "note-books",
    title: "Books to read next",
    pinned: false,
    updated: "2026-11-02",
    tags: ["reading"],
    linked: [],
    blocks: [
      { kind: "li", text: "A long history of small things" },
      { kind: "li", text: "Notes on quiet work" },
      { kind: "li", text: "The patient gardener" },
    ],
  },
  {
    id: "note-insurance",
    title: "Insurance renewals this year",
    pinned: false,
    updated: "2026-10-29",
    tags: ["insurance", "finance"],
    linked: [L("doc-home-policy"), L("veh-scooter")],
    blocks: [
      { kind: "p", text: "Compare at least two quotes before each renewal." },
      { kind: "h", text: "Due soon" },
      { kind: "li", text: "Home insurance: January" },
      { kind: "li", text: "Scooter: December" },
    ],
  },
  {
    id: "note-recipes",
    title: "Weeknight recipes",
    pinned: false,
    updated: "2026-10-20",
    tags: ["home"],
    linked: [],
    blocks: [{ kind: "p", text: "Dal, rice and a quick cabbage stir-fry. Twenty-five minutes, one pan." }],
  },
  {
    id: "note-sip",
    title: "SIP review notes",
    pinned: false,
    updated: "2026-10-04",
    tags: ["finance"],
    linked: [L("inv-mf")],
    blocks: [{ kind: "p", text: "Keep the monthly amount the same until the April review." }],
  },
  {
    id: "note-gifts",
    title: "Gift ideas for the family",
    pinned: false,
    updated: "2026-09-21",
    tags: ["personal"],
    linked: [],
    blocks: [
      { kind: "li", text: "A good umbrella" },
      { kind: "li", text: "Plant pots for the balcony" },
    ],
  },
];

export type IdeaStatus = "spark" | "exploring" | "in-progress" | "parked" | "done";

export const IDEA_STATUSES: { id: IdeaStatus; label: string }[] = [
  { id: "spark", label: "Spark" },
  { id: "exploring", label: "Exploring" },
  { id: "in-progress", label: "In progress" },
  { id: "parked", label: "Parked" },
  { id: "done", label: "Done" },
];

export interface Idea {
  id: string;
  text: string;
  status: IdeaStatus;
  collection: string;
  tags: string[];
  starred: boolean;
  created: string;
}

export const ideas: Idea[] = [
  { id: "i1", text: "Balcony herb garden with a drip line", status: "exploring", collection: "Home", tags: ["garden"], starred: true, created: "2026-11-24" },
  { id: "i2", text: "Monthly money check-in on the first Sunday", status: "in-progress", collection: "Money", tags: ["habit"], starred: true, created: "2026-11-20" },
  { id: "i3", text: "Learn to bake sourdough", status: "spark", collection: "Learning", tags: [], starred: false, created: "2026-11-19" },
  { id: "i4", text: "Scan old family photos before they fade", status: "spark", collection: "Home", tags: ["photos"], starred: false, created: "2026-11-15" },
  { id: "i5", text: "Weekend cycling route along the lake", status: "parked", collection: "Health", tags: [], starred: false, created: "2026-11-02" },
  { id: "i6", text: "Switch the scooter insurance to annual renewals", status: "done", collection: "Money", tags: ["insurance"], starred: false, created: "2026-10-28" },
  { id: "i7", text: "Write down the story of how grandparents met", status: "exploring", collection: "Family", tags: [], starred: false, created: "2026-10-25" },
  { id: "i8", text: "Book club with neighbours", status: "spark", collection: "Social", tags: [], starred: false, created: "2026-10-19" },
  { id: "i9", text: "Emergency fund to six months of expenses", status: "in-progress", collection: "Money", tags: ["savings"], starred: true, created: "2026-10-10" },
  { id: "i10", text: "Repaint the study", status: "parked", collection: "Home", tags: [], starred: false, created: "2026-09-30" },
];

export interface LifecycleItem {
  id: string;
  module: LinkModule;
  title: string;
  detail: string;
  /** Date it was archived or moved to trash. */
  on: string;
}

export const archivedItems: LifecycleItem[] = [
  { id: "a1", module: "notes", title: "Old apartment move checklist", detail: "Note", on: "2026-08-14" },
  { id: "a2", module: "notes", title: "Wedding guest list draft", detail: "Note", on: "2026-06-02" },
  { id: "a3", module: "documents", title: "Expired driving licence", detail: "Identity document", on: "2026-05-11" },
  { id: "a4", module: "vehicles", title: "Old Example Motorcycle", detail: "Vehicle · sold", on: "2026-03-20" },
  { id: "a5", module: "notes", title: "2025 resolutions", detail: "Note", on: "2026-01-04" },
];

export const trashedItems: LifecycleItem[] = [
  { id: "t1", module: "notes", title: "Untitled note", detail: "Note", on: "2026-11-24" },
  { id: "t2", module: "documents", title: "Blurry passport scan", detail: "Document · 2 files", on: "2026-11-20" },
  { id: "t3", module: "notes", title: "Shopping list", detail: "Note", on: "2026-11-09" },
  { id: "t4", module: "notes", title: "Draft email to landlord", detail: "Note", on: "2026-11-01" },
  { id: "t5", module: "documents", title: "Old rent agreement", detail: "Document · 1 file", on: "2026-10-30" },
];

export const TRASH_RETENTION_DAYS = 30;
