import { describe, expect, it } from "vitest";
import { sectionAddItem } from "@/lib/nav";

describe("sectionAddItem", () => {
  it("opens the form of the current section", () => {
    expect(sectionAddItem("/documents")?.href).toBe("/documents?new=1");
    expect(sectionAddItem("/notes/dates")?.href).toBe("/notes/dates?new=1");
    expect(sectionAddItem("/debit-cards")?.href).toBe("/debit-cards?new=1");
  });

  it("has no single form on Home, Shared or Settings", () => {
    for (const path of ["/", "/shared", "/settings/security"]) expect(sectionAddItem(path)).toBeUndefined();
  });
});
