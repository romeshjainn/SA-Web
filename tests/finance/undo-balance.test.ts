import { describe, expect, it } from "vitest";
import { undoBankBalance, undoOutstanding, withBankBalance, withOutstanding } from "@/lib/balances";
import { account, creditCard } from "../relations/fixtures";

const AT = "2026-12-02T10:00:00.000Z";

describe("undoing a balance", () => {
  it("restores the balance and keeps other edits made since", () => {
    const before = account("a1", { balance: 1000 });
    const edited = { ...withBankBalance(before, 600, AT), nickname: "Renamed" };
    const undone = undoBankBalance(edited, before);
    expect(undone).toMatchObject({ balance: 1000, nickname: "Renamed" });
    expect(undone.balanceHistory).toBe(before.balanceHistory);
  });

  it("reopens bills the payment had settled", () => {
    const before = creditCard("c1", undefined, {
      outstanding: 500,
      statements: [{ id: "b1", statementDate: "2026-11-05", dueDate: "2026-12-10", amount: 500 }],
    });
    const paid = { ...withOutstanding(before, 0, AT), nickname: "Renamed" };
    expect(paid.statements?.[0].paidOn).toBeDefined();
    const undone = undoOutstanding(paid, before);
    expect(undone).toMatchObject({ outstanding: 500, nickname: "Renamed" });
    expect(undone.statements?.[0].paidOn).toBeUndefined();
  });
});
