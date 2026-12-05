/** Synthetic design data for the Document Vault (ADR-0006). All numbers are fake. Delete by Phase 21. */
import { linkableRecords, type LinkedRecord } from "./notes";

export type DocumentCategory =
  | "identity"
  | "property"
  | "medical"
  | "education"
  | "tax"
  | "insurance"
  | "employment"
  | "financial"
  | "vehicle"
  | "personal";

export const DOCUMENT_CATEGORIES: { id: DocumentCategory; label: string }[] = [
  { id: "identity", label: "Identity" },
  { id: "property", label: "Property" },
  { id: "medical", label: "Medical" },
  { id: "education", label: "Education" },
  { id: "tax", label: "Tax" },
  { id: "insurance", label: "Insurance" },
  { id: "employment", label: "Employment" },
  { id: "financial", label: "Financial" },
  { id: "vehicle", label: "Vehicle" },
  { id: "personal", label: "Personal" },
];

/** How the abstract page thumbnail is drawn. */
export type PageLayout = "id-card" | "form" | "letter" | "certificate" | "statement" | "photo";

export interface DocumentVersion {
  id: string;
  label: string;
  date: string;
  sizeKb: number;
  note: string;
}

export interface VaultDocument {
  id: string;
  title: string;
  type: string;
  category: DocumentCategory;
  layout: PageLayout;
  holder: string;
  number?: string;
  issuer?: string;
  issued?: string;
  expires?: string;
  pages: number;
  fileKind: "PDF" | "JPG" | "PNG";
  sizeKb: number;
  favorite: boolean;
  tags: string[];
  notes?: string;
  reminderLeadDays: number[];
  versions: DocumentVersion[];
  linked: LinkedRecord[];
}

const link = (...ids: string[]) => linkableRecords.filter((r) => ids.includes(r.id));
const v1 = (date: string, sizeKb: number): DocumentVersion[] => [
  { id: "v1", label: "Version 1", date, sizeKb, note: "Original upload" },
];

export const documents: VaultDocument[] = [
  {
    id: "doc-passport", title: "Passport", type: "Passport", category: "identity", layout: "id-card",
    holder: "Asha Example", number: "Z0000001", issuer: "Example Passport Office", issued: "2017-02-14", expires: "2027-02-13",
    pages: 2, fileKind: "PDF", sizeKb: 1840, favorite: true, tags: ["travel"], reminderLeadDays: [180, 90, 30],
    notes: "Renewal needs the old passport and two photos.",
    versions: [
      { id: "v2", label: "Version 2", date: "2026-03-02", sizeKb: 1840, note: "Clearer scan of the address page" },
      { id: "v1", label: "Version 1", date: "2024-07-19", sizeKb: 2210, note: "Original upload" },
    ],
    linked: link("note-trip"),
  },
  {
    id: "doc-pan", title: "PAN card", type: "PAN", category: "identity", layout: "id-card",
    holder: "Asha Example", number: "ABCDE1234F", issuer: "Income Tax Department (sample)", issued: "2012-08-01",
    pages: 1, fileKind: "JPG", sizeKb: 420, favorite: true, tags: [], reminderLeadDays: [],
    versions: v1("2024-07-19", 420), linked: link("bank-savings", "note-tax"),
  },
  {
    id: "doc-aadhaar", title: "Aadhaar", type: "Aadhaar", category: "identity", layout: "id-card",
    holder: "Asha Example", number: "999900000001", issuer: "UIDAI (sample)", issued: "2014-05-20",
    pages: 1, fileKind: "PDF", sizeKb: 610, favorite: false, tags: [], reminderLeadDays: [],
    versions: v1("2024-07-19", 610), linked: link("bank-savings"),
  },
  {
    id: "doc-dl", title: "Driving licence", type: "Driving licence", category: "identity", layout: "id-card",
    holder: "Asha Example", number: "KA0020190000001", issuer: "Example RTO", issued: "2019-01-10", expires: "2026-12-18",
    pages: 2, fileKind: "PDF", sizeKb: 900, favorite: false, tags: [], reminderLeadDays: [90, 30, 7],
    versions: v1("2024-08-02", 900), linked: link("veh-hatch"),
  },
  {
    id: "doc-home-policy", title: "Home insurance policy", type: "Insurance", category: "insurance", layout: "form",
    holder: "Asha Example", number: "POL-0000-4471", issuer: "Example General Insurance", issued: "2026-01-15", expires: "2027-01-14",
    pages: 14, fileKind: "PDF", sizeKb: 3280, favorite: false, tags: ["home"], reminderLeadDays: [60, 30, 7],
    versions: v1("2026-01-16", 3280), linked: link("bank-joint"),
  },
  {
    id: "doc-health", title: "Family health insurance", type: "Insurance", category: "insurance", layout: "form",
    holder: "Asha Example and family", number: "HLT-0000-2209", issuer: "Example Health Insurance", issued: "2025-12-20", expires: "2026-12-19",
    pages: 22, fileKind: "PDF", sizeKb: 4120, favorite: true, tags: ["health"], reminderLeadDays: [30, 7],
    versions: v1("2025-12-21", 4120), linked: link("card-visa"),
  },
  {
    id: "doc-rc", title: "Registration certificate", type: "Vehicle RC", category: "vehicle", layout: "id-card",
    holder: "Asha Example", number: "KA00EX0001", issuer: "Example RTO", issued: "2021-06-04", expires: "2036-06-03",
    pages: 1, fileKind: "PDF", sizeKb: 520, favorite: false, tags: ["car"], reminderLeadDays: [90],
    versions: v1("2024-08-02", 520), linked: link("veh-hatch"),
  },
  {
    id: "doc-puc", title: "PUC certificate", type: "PUC", category: "vehicle", layout: "certificate",
    holder: "Asha Example", number: "PUC-000-1188", issuer: "Example Emission Centre", issued: "2026-06-09", expires: "2026-12-08",
    pages: 1, fileKind: "JPG", sizeKb: 310, favorite: false, tags: ["car"], reminderLeadDays: [14, 3],
    versions: v1("2026-06-09", 310), linked: link("veh-hatch"),
  },
  {
    id: "doc-sale-deed", title: "Apartment sale deed", type: "Property deed", category: "property", layout: "letter",
    holder: "Asha Example", number: "DEED-2019-000123", issuer: "Example Sub-Registrar Office", issued: "2019-09-30",
    pages: 38, fileKind: "PDF", sizeKb: 9800, favorite: true, tags: ["home"], reminderLeadDays: [],
    versions: v1("2024-07-21", 9800), linked: link("doc-home-policy"),
  },
  {
    id: "doc-degree", title: "Degree certificate", type: "Certificate", category: "education", layout: "certificate",
    holder: "Asha Example", issuer: "Example University", issued: "2014-06-21",
    pages: 1, fileKind: "PNG", sizeKb: 1540, favorite: false, tags: [], reminderLeadDays: [],
    versions: v1("2024-07-22", 1540), linked: [],
  },
  {
    id: "doc-vaccine", title: "Vaccination record", type: "Medical record", category: "medical", layout: "statement",
    holder: "Asha Example", issuer: "Example City Clinic", issued: "2025-10-02",
    pages: 3, fileKind: "PDF", sizeKb: 780, favorite: false, tags: ["health"], reminderLeadDays: [],
    versions: v1("2025-10-03", 780), linked: [],
  },
  {
    id: "doc-itr", title: "Income tax return 2025–26", type: "Tax return", category: "tax", layout: "statement",
    holder: "Asha Example", number: "ACK-0000000042", issuer: "Income Tax Department (sample)", issued: "2026-07-18",
    pages: 6, fileKind: "PDF", sizeKb: 1210, favorite: false, tags: ["tax"], reminderLeadDays: [],
    versions: v1("2026-07-18", 1210), linked: link("note-tax"),
  },
  {
    id: "doc-offer", title: "Employment offer letter", type: "Employment", category: "employment", layout: "letter",
    holder: "Asha Example", issuer: "Northwind Traders (sample)", issued: "2023-03-01",
    pages: 4, fileKind: "PDF", sizeKb: 640, favorite: false, tags: ["work"], reminderLeadDays: [],
    versions: v1("2024-07-23", 640), linked: [],
  },
  {
    id: "doc-fd", title: "Fixed deposit receipt", type: "Financial", category: "financial", layout: "statement",
    holder: "Asha Example", number: "FD-0000-9921", issuer: "Northwind Bank", issued: "2025-12-01", expires: "2026-12-31",
    pages: 1, fileKind: "PDF", sizeKb: 230, favorite: false, tags: [], reminderLeadDays: [30, 7],
    versions: v1("2025-12-02", 230), linked: link("bank-savings"),
  },
  {
    id: "doc-photo", title: "Passport-size photo", type: "Photo", category: "personal", layout: "photo",
    holder: "Asha Example", issued: "2026-02-20",
    pages: 1, fileKind: "JPG", sizeKb: 180, favorite: false, tags: ["travel"], reminderLeadDays: [],
    versions: v1("2026-02-20", 180), linked: link("doc-passport"),
  },
];

/** Upload validation limits shown in the UI. */
export const UPLOAD_LIMIT_MB = 25;
export const ACCEPTED_TYPES = ["PDF", "JPG", "PNG", "HEIC"];

/** Files the design upload flow "adds" when the person drops or chooses files. */
export const sampleUploadFiles: { name: string; sizeMb: number; outcome: "ok" | "too-large" | "unsupported" }[] = [
  { name: "voter-id-front.jpg", sizeMb: 1.2, outcome: "ok" },
  { name: "voter-id-back.jpg", sizeMb: 1.1, outcome: "ok" },
  { name: "scan-raw.tiff", sizeMb: 31.4, outcome: "too-large" },
  { name: "notes.docx", sizeMb: 0.2, outcome: "unsupported" },
];
