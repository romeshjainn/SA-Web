import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getCounts, getExpiringItems, getRecentItems, totalItems } from "@/lib/selectors";
import { account, contact, creditCard, credential, debitCard, doc, note, vehicle } from "../relations/fixtures";
import { vaultState } from "./fixtures";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 10, 29, 12, 0, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("getExpiringItems", () => {
  it("includes expired and due-soon documents, sorted by days left, with deep links", () => {
    const state = vaultState({
      documents: [
        doc("d-later", { title: "Licence", expiresOn: "2027-01-10" }),
        doc("d-expired", { title: "Old passport", expiresOn: "2026-11-01" }),
        doc("d-far", { title: "PAN", expiresOn: "2030-01-01" }),
        doc("d-none", { title: "Aadhaar" }),
      ],
    });
    const items = getExpiringItems(state);
    expect(ids(items)).toEqual(["d-expired", "d-later"]);
    expect(items[0].status.tone).toBe("expired");
    expect(items[1]).toMatchObject({ status: { tone: "upcoming", days: 42 }, href: "/documents?id=d-later" });
  });

  it("uses a document's own reminder window when set", () => {
    const state = vaultState({
      documents: [
        doc("d-90", { expiresOn: "2027-02-12", reminderDays: 90 }),
        doc("d-7", { expiresOn: "2026-12-20", reminderDays: 7 }),
        doc("d-zero", { expiresOn: "2026-11-29", reminderDays: 0 }),
      ],
    });
    const items = getExpiringItems(state);
    expect(ids(items)).toEqual(["d-zero", "d-90"]);
    const far = items.find((item) => item.id === "d-90")!;
    expect(far.status).toEqual({ tone: "upcoming", days: 75, label: "Expires in 75 days" });
  });

  it("ignores invalid reminder values and falls back to the default window", () => {
    const state = vaultState({ documents: [doc("d", { expiresOn: "2026-12-29", reminderDays: Number.NaN })] });
    expect(ids(getExpiringItems(state))).toEqual(["d"]);
  });

  it("tracks vehicle insurance, PUC, registration and extra vehicle documents without duplicates", () => {
    const state = vaultState({
      vehicles: [
        vehicle("v1", {
          nickname: "City car",
          insurance: { provider: "Acko", policyNumber: "P1", plan: "", idv: "", premium: "", ncb: "", validTill: "2026-12-05" },
          puc: { certificateNumber: "C1", centre: "", validTill: "2026-11-20" },
          registration: { rto: "", registeredOn: "", validTill: "2027-01-15", chassisNumber: "", engineNumber: "", vehicleClass: "" },
          documents: [
            { id: "f-ins", kind: "insurance", title: "Policy PDF", file: {} as never, addedOn: "2026-01-01", expiresOn: "2026-12-05" },
            { id: "f-fast", kind: "other", title: "FASTag", file: {} as never, addedOn: "2026-01-01", expiresOn: "2026-12-10" },
            { id: "f-new-ins", kind: "insurance", title: "Renewed policy", file: {} as never, addedOn: "2026-01-01", expiresOn: "2027-01-01" },
          ],
        }),
      ],
    });
    const items = getExpiringItems(state);
    expect(ids(items)).toEqual(["v1-puc", "v1-ins", "v1-doc-f-fast", "v1-doc-f-new-ins", "v1-rc"]);
    expect(items.find((item) => item.id === "v1-doc-f-fast")?.title).toBe("City car · FASTag");
    expect(items.every((item) => item.href === "/vehicle?id=v1")).toBe(true);
  });

  it("skips PUC reminders for electric vehicles", () => {
    const state = vaultState({
      vehicles: [
        vehicle("ev", {
          fuel: "Electric",
          puc: { certificateNumber: "C1", centre: "", validTill: "2026-11-20" },
          documents: [{ id: "f-puc", kind: "puc", title: "Old PUC", file: {} as never, addedOn: "2026-01-01", expiresOn: "2026-12-01" }],
        }),
      ],
    });
    expect(ids(getExpiringItems(state))).toEqual([]);
  });

  it("tolerates vehicles saved without optional sections", () => {
    const bare = vehicle("v2");
    const state = vaultState({ vehicles: [{ ...bare, puc: undefined, documents: undefined as never }] });
    expect(getExpiringItems(state)).toEqual([]);
  });

  it("includes debit and credit cards by the last day of their expiry month", () => {
    const state = vaultState({
      bankAccounts: [account("a1")],
      debitCards: [debitCard("dc", "a1", { expiry: "12/26", number: "4111111111114821" })],
      creditCards: [creditCard("cc", undefined, { expiry: "10/30" }), creditCard("cc-old", undefined, { expiry: "10/26", nickname: "Old" })],
    });
    const items = getExpiringItems(state);
    expect(ids(items)).toEqual(["cc-old", "dc"]);
    expect(items[1]).toMatchObject({ subtitle: "Debit card ·· 4821", date: "2026-12-31", href: "/debit-cards?id=dc" });
    expect(items[0].href).toBe("/credit-cards?id=cc-old");
  });
});

describe("getRecentItems", () => {
  it("orders by the latest of update or access and labels the activity", () => {
    const state = vaultState({
      documents: [doc("d1", { title: "Passport" })],
      notes: [note("n1", { title: "Wi-Fi" })],
      credentials: [credential("c1", { name: "Mail" })],
      contacts: [contact("ct1")],
    });
    const meta = {
      d1: { createdAt: "2026-11-01T00:00:00Z", updatedAt: "2026-11-01T00:00:00Z" },
      n1: { createdAt: "2026-11-01T00:00:00Z", updatedAt: "2026-11-10T00:00:00Z", accessedAt: "2026-11-28T00:00:00Z" },
      c1: { createdAt: "2026-11-01T00:00:00Z", updatedAt: "2026-11-20T00:00:00Z", accessedAt: "2026-11-02T00:00:00Z" },
    };
    const recent = getRecentItems(state, meta);
    expect(recent.map((item) => [item.title, item.activity, item.href])).toEqual([
      ["Wi-Fi", "opened", "/notes?id=n1"],
      ["Mail", "updated", "/passwords?id=c1"],
      ["Passport", "added", "/documents?id=d1"],
    ]);
    expect(recent[0].section).toBe("Notes");
  });

  it("respects the limit and skips entries with invalid timestamps", () => {
    const state = vaultState({ notes: [note("a"), note("b"), note("c")] });
    const meta = {
      a: { createdAt: "x", updatedAt: "2026-11-01T00:00:00Z" },
      b: { createdAt: "x", updatedAt: "2026-11-02T00:00:00Z" },
      c: { createdAt: "x", updatedAt: "not a date" },
    };
    expect(ids(getRecentItems(state, meta, 1))).toEqual(["notes:b"]);
    expect(getRecentItems(state, meta)).toHaveLength(2);
  });
});

describe("counts", () => {
  it("counts every module and excludes shares from the total", () => {
    const state = vaultState(
      { documents: [doc("d")], notes: [note("n")], contacts: [contact("c")] },
      { shares: [{ status: "active" } as never, { status: "revoked" } as never] }
    );
    expect(getCounts(state)).toMatchObject({ "/documents": 1, "/notes": 1, "/emails-mobile": 1, "/shared": 1 });
    expect(totalItems(state)).toBe(3);
  });
});
