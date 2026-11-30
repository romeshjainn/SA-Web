import type { VaultDocument } from "@/lib/types";

export const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4, 5, 6, 7, 8]);
export const PDF_BYTES = new TextEncoder().encode("%PDF-1.7\n1 0 obj << >> endobj\n%%EOF");

export function makeDocument(overrides: Partial<VaultDocument> = {}): VaultDocument {
  return {
    id: "doc-aadhaar",
    type: "aadhaar",
    title: "Aadhaar card",
    holder: "Asha Verma",
    number: "1234 5678 9012",
    issuer: "UIDAI",
    issuedOn: "2019-04-01",
    values: { dob: "1992-03-14", gender: "Female", mobile: "", address: "12 Lake Road, Pune" },
    customFields: [
      { id: "c1", label: "Enrolment ID", value: "EN-42" },
      { id: "c2", label: "  ", value: "dropped" },
    ],
    files: [
      { id: "f-front", name: "front.png", kind: "image", sizeKb: 1 },
      { id: "f-scan", name: "../scan<1>.pdf", kind: "pdf", sizeKb: 1, pages: 2 },
    ],
    updatedAt: "2026-11-01T10:00:00",
    ...overrides,
  };
}

export const TOKEN = "q1w2e3r4t5y6u7i8o9p0a1s2d3f4g5h6j7k8l9z0xcA";
