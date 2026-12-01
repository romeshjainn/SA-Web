import { describe, expect, it } from "vitest";
import { pairTransfers } from "@/lib/sms/transfers";
import { account, creditCard } from "../relations/fixtures";
import { HOUR, MINUTE, NOW, record } from "./fixtures";

const owners = {
  bankAccounts: [account("a1"), account("a2", { bank: "icici", accountNumber: "000401234321" }), account("a3", { bank: "sbi", accountNumber: "30001119999" })],
  creditCards: [creditCard("c1")],
  debitCards: [],
};
const debit = (extra = {}) => record({ direction: "debit", amount: 5000, ...extra });
const credit = (id: string, extra = {}) => record({ target: { type: "bank", id }, direction: "credit", amount: 5000, ...extra });
const paired = (records: ReturnType<typeof record>[]) => pairTransfers(records, owners).filter(({ transferId }) => transferId).length;

describe("pairTransfers", () => {
  it("pairs a shared reference", () => {
    expect(paired([debit({ reference: "U1" }), credit("a2", { reference: "U1", at: NOW + HOUR })])).toBe(2);
  });

  it("pairs by the named counterparty account close in time", () => {
    expect(paired([debit({ counterparty: "4321" }), credit("a2", { at: NOW + MINUTE })])).toBe(2);
    expect(paired([debit({ counterparty: "4321" }), credit("a2", { at: NOW + 2 * HOUR })])).toBe(0);
  });

  it("pairs a card bill payment", () => {
    expect(paired([debit({ reference: "U1" }), record({ target: { type: "card", id: "c1" }, direction: "credit", amount: 5000, reference: "U1" })])).toBe(2);
  });

  it("leaves uncertain matches alone", () => {
    expect(paired([debit(), credit("a2")])).toBe(0);
    expect(paired([debit({ reference: "U1" }), credit("a2", { reference: "U2" })])).toBe(0);
    expect(paired([debit({ reference: "U1" }), credit("a2", { reference: "U1" }), credit("a3", { reference: "U1" })])).toBe(0);
    expect(paired([debit({ reference: "U1" }), credit("a2", { reference: "U1", amount: 4999 })])).toBe(0);
    expect(paired([debit({ reference: "U1" }), credit("a1", { reference: "U1" })])).toBe(0);
  });
});
