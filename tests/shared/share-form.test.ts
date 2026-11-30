import { describe, expect, it } from "vitest";
import type { DocumentFile, VaultDocument } from "@/lib/types";
import {
  DAY_MS,
  HOUR_MS,
  customExpiry,
  defaultFileIds,
  firstInvalidField,
  maxViewsIssue,
  parseMaxViews,
  passwordIssue,
  recipientIssue,
  resolveExpiry,
  sanitizeViewLimit,
  validateShareForm,
  type ShareFormValues,
} from "@/components/shared/share-form";

const NOW = new Date(2026, 10, 28, 12, 0, 0).getTime();

const uploaded: DocumentFile = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "front.png",
  kind: "image",
  sizeKb: 10,
  sizeBytes: 10_240,
  sha256: "a".repeat(64),
  wrappedKey: { v: 1, iv: "iv", ct: "ct" },
};
const pending: DocumentFile = { id: "local-file", name: "scan.pdf", kind: "pdf", sizeKb: 5 };

const values = (overrides: Partial<ShareFormValues> = {}): ShareFormValues => ({
  preset: "24h",
  customDate: "",
  recipient: "",
  password: "",
  maxViews: "",
  fileIds: [],
  ...overrides,
});

describe("share form rules", () => {
  it("resolves presets and end-of-day custom dates", () => {
    expect(resolveExpiry({ preset: "1h", customDate: "" }, NOW)?.getTime()).toBe(NOW + HOUR_MS);
    expect(resolveExpiry({ preset: "30d", customDate: "" }, NOW)?.getTime()).toBe(NOW + 30 * DAY_MS);
    const custom = resolveExpiry({ preset: "custom", customDate: "2026-12-05" }, NOW)!;
    expect([custom.getFullYear(), custom.getMonth(), custom.getDate(), custom.getHours(), custom.getMinutes()]).toEqual([2026, 11, 5, 23, 59]);
    expect(customExpiry("2026-02-31")).toBeNull();
    expect(customExpiry("05/12/2026")).toBeNull();
  });

  it("validates the custom date window", () => {
    expect(validateShareForm(values({ preset: "custom" }), NOW).customDate).toBe("Choose a date.");
    expect(validateShareForm(values({ preset: "custom", customDate: "2027-06-01" }), NOW).customDate).toMatch(/90 days/);
    expect(validateShareForm(values({ preset: "custom", customDate: "2026-12-01" }), NOW).customDate).toBeUndefined();
  });

  it("checks password length, blank-only passwords and allows none", () => {
    expect(passwordIssue("")).toBeNull();
    expect(passwordIssue("short")).toBe("Use at least 8 characters.");
    expect(passwordIssue("        ")).toMatch(/only spaces/);
    expect(passwordIssue("x".repeat(129))).toMatch(/at most 128/);
    expect(passwordIssue("correct horse")).toBeNull();
  });

  it("keeps view limits to whole numbers from 1 to 1000", () => {
    expect(sanitizeViewLimit("1,2a3")).toBe("123");
    expect(sanitizeViewLimit("123456")).toBe("1234");
    expect(maxViewsIssue("")).toBeNull();
    expect(maxViewsIssue("0")).toMatch(/1 to 1000/);
    expect(maxViewsIssue("1001")).toMatch(/1 to 1000/);
    expect(maxViewsIssue("2.5")).toMatch(/whole number/);
    expect(parseMaxViews("007")).toBe(7);
    expect(parseMaxViews("")).toBeNull();
    expect(parseMaxViews("0")).toBeNull();
  });

  it("limits the private recipient label", () => {
    expect(recipientIssue("")).toBeNull();
    expect(recipientIssue("HR at Acme")).toBeNull();
    expect(recipientIssue("x".repeat(81))).toMatch(/80 characters/);
  });

  it("orders errors so the first invalid field gets focus", () => {
    const errors = validateShareForm(values({ preset: "custom", password: "short", maxViews: "0", recipient: "x".repeat(90) }), NOW);
    expect(firstInvalidField(errors)).toBe("customDate");
    expect(firstInvalidField(validateShareForm(values({ password: "short", maxViews: "0" }), NOW))).toBe("password");
    expect(firstInvalidField(validateShareForm(values(), NOW))).toBeNull();
    const many = Array.from({ length: 51 }, (_, index) => `f${index}`);
    expect(firstInvalidField(validateShareForm(values({ fileIds: many }), NOW))).toBe("files");
  });

  it("preselects only files that finished uploading", () => {
    const doc = { files: [uploaded, pending] } as VaultDocument;
    expect(defaultFileIds([doc])).toEqual([uploaded.id]);
  });
});
