import { describe, expect, it } from "vitest";
import { countResults, normalizeSearch, searchTokens, searchVault } from "@/components/layout/vault-search";
import { account, contact, creditCard, credential, debitCard, doc, note, vehicle } from "../relations/fixtures";
import { vaultState } from "./fixtures";

const state = vaultState({
  documents: [
    doc("d-pass", { title: "Passport", number: "Z1234567", tags: ["travel"], links: [{ collection: "notes", id: "n-trip" }] }),
    doc("d-pan", { type: "pan", title: "PAN card", number: "ABCDE1234F", customFields: [{ id: "f", label: "Filed with", value: "Secret CA" }] }),
    doc("d-custom", { type: "custom", title: "Club membership", customTypeLabel: "Membership" }),
  ],
  vehicles: [vehicle("v1", { nickname: "City car", registrationNumber: "KA 01 AB 1234" })],
  bankAccounts: [account("a1", { nickname: "Salary", accountNumber: "50100012345678" })],
  debitCards: [debitCard("dc1", "a1", { number: "4111111111114821" })],
  creditCards: [creditCard("cc1", undefined, { nickname: "Travel card", number: "5500000000009999" })],
  credentials: [credential("c1", { name: "Netflix", url: "https://www.netflix.com/login", username: "asha@example.com", notes: "pin 4455" })],
  contacts: [contact("ct1", { kind: "phone", value: "+91 98765 43210", label: "Personal mobile" })],
  notes: [
    note("n-trip", { title: "Goa trip", content: "Book the ferry tickets and confirm the homestay booking on Friday.", tags: ["holiday"] }),
    note("n-list", { title: "Groceries", checklist: [{ id: "x", text: "Basmati rice", done: false }] }),
  ],
});

function find(query: string, options?: Parameters<typeof searchVault>[2]) {
  return searchVault(state, query, options).flatMap((group) => group.results);
}

describe("search tokens", () => {
  it("lowercases, strips accents and splits on whitespace", () => {
    expect(normalizeSearch("Café")).toBe("cafe");
    expect(searchTokens("  Goa   TRIP ")).toEqual(["goa", "trip"]);
    expect(searchTokens("   ")).toEqual([]);
  });
});

describe("searchVault", () => {
  it("returns nothing for an empty query", () => {
    expect(searchVault(state, "  ")).toEqual([]);
  });

  it("covers every collection with deep links built from hrefForItem", () => {
    const hrefs = [
      find("passport")[0].href,
      find("city car")[0].href,
      find("salary")[0].href,
      find("4821")[0].href,
      find("travel card")[0].href,
      find("netflix")[0].href,
      find("personal mobile")[0].href,
      find("groceries")[0].href,
    ];
    expect(hrefs).toEqual([
      "/documents?id=d-pass",
      "/vehicle?id=v1",
      "/bank-accounts?id=a1",
      "/debit-cards?id=dc1",
      "/credit-cards?id=cc1",
      "/passwords?id=c1",
      "/emails-mobile?id=ct1",
      "/notes?id=n-list",
    ]);
  });

  it("matches tags and explains the match", () => {
    const [result] = find("holiday");
    expect(result.key).toBe("notes:n-trip");
    expect(result.match).toBe("Tag: holiday");
  });

  it("matches note content with a snippet, hidden when privacy mode is on", () => {
    expect(find("ferry")[0].match).toMatch(/^Note: .*ferry/);
    expect(find("ferry", { masked: true })[0].match).toBe("Matches note");
  });

  it("matches checklist entries", () => {
    expect(find("basmati")[0]).toMatchObject({ key: "notes:n-list", match: "Checklist: Basmati rice" });
  });

  it("matches contact values ignoring spacing", () => {
    expect(find("9876543210")[0].key).toBe("contacts:ct1");
    expect(find("98765 43210")[0].key).toBe("contacts:ct1");
  });

  it("matches registration numbers without spaces", () => {
    expect(find("ka01ab1234")[0].key).toBe("vehicles:v1");
  });

  it("finds items through their related items", () => {
    const keys = find("goa trip").map((result) => result.key);
    expect(keys[0]).toBe("notes:n-trip");
    const related = find("goa trip").find((result) => result.key === "documents:d-pass");
    expect(related?.match).toBe("Related to: Goa trip");
  });

  it("finds custom type labels and custom fields without revealing private values", () => {
    expect(find("membership")[0].key).toBe("documents:d-custom");
    const byValue = find("secret ca")[0];
    expect(byValue.key).toBe("documents:d-pan");
    expect(byValue.match).toBe("Matches filed with");
    expect(byValue.match).not.toContain("Secret");
  });

  it("matches document numbers without echoing them", () => {
    const [result] = find("abcde1234f");
    expect(result.key).toBe("documents:d-pan");
    expect(result.match).toBe("Matches document number");
  });

  it("never matches secrets such as passwords, CVVs or full card numbers", () => {
    expect(find("correct horse")).toEqual([]);
    expect(find("4111111111114821")).toEqual([]);
    expect(find("50100012345678")).toEqual([]);
  });

  it("requires every word to match and ranks title matches first", () => {
    expect(find("netflix ferry")).toEqual([]);
    const travel = searchVault(state, "travel");
    expect(travel[0].results[0].key).toBe("creditCards:cc1");
    expect(countResults(travel)).toBe(2);
  });

  it("caps results per group", () => {
    const many = vaultState({ notes: Array.from({ length: 15 }, (_, index) => note(`n${index}`, { title: `Receipt ${index}` })) });
    const groups = searchVault(many, "receipt", { limitPerGroup: 5 });
    expect(groups[0].results).toHaveLength(5);
  });
});
