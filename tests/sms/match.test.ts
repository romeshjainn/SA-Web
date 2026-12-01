import { describe, expect, it } from "vitest";
import { matchTarget } from "@/lib/sms/match";
import { account, creditCard, debitCard } from "../relations/fixtures";

const owners = (extra: Partial<Parameters<typeof matchTarget>[1]> = {}) => ({ bankAccounts: [account("a1")], creditCards: [creditCard("c1")], debitCards: [], ...extra });

describe("matchTarget", () => {
  it("matches an account by bank and ending", () => {
    expect(matchTarget({ issuer: "hdfc", kind: "account", tail: "5678" }, owners())).toEqual({ type: "bank", id: "a1" });
    expect(matchTarget({ issuer: "icici", kind: "account", tail: "5678" }, owners())).toBeNull();
    expect(matchTarget({ issuer: "hdfc", kind: "account", tail: "78" }, owners())).toBeNull();
  });

  it("skips ambiguous endings", () => {
    const bankAccounts = [account("a1"), account("a2", { accountNumber: "60200012345678" })];
    expect(matchTarget({ issuer: "hdfc", kind: "account", tail: "5678" }, owners({ bankAccounts }))).toBeNull();
    expect(matchTarget({ issuer: "hdfc", kind: "card", tail: "0004" }, owners({ debitCards: [debitCard("d1", "a1", { number: "4000000000000004" })] }))).toBeNull();
  });

  it("matches cards, resolving debit cards to their account", () => {
    const debitCards = [debitCard("d1", "a1")];
    expect(matchTarget({ issuer: "hdfc", kind: "card", tail: "0004" }, owners({ debitCards }))).toEqual({ type: "card", id: "c1" });
    expect(matchTarget({ issuer: "hdfc", kind: "card", tail: "1111" }, owners({ debitCards }))).toEqual({ type: "bank", id: "a1" });
    expect(matchTarget({ issuer: "hdfc", kind: "credit-card", tail: "1111" }, owners({ debitCards }))).toBeNull();
  });

  it("matches other banks by name", () => {
    const bankAccounts = [account("a1", { bank: "other", bankName: "Canara Bank" })];
    expect(matchTarget({ issuer: "canara", kind: "account", tail: "5678" }, owners({ bankAccounts }))).toEqual({ type: "bank", id: "a1" });
    expect(matchTarget({ issuer: "pnb", kind: "account", tail: "5678" }, owners({ bankAccounts }))).toBeNull();
  });
});
