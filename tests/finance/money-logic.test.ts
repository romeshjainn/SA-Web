import { describe, expect, it } from "vitest";
import type { Holding } from "@/lib/types";
import { CASH_ID, canMove, getMoneyCategories, getMoveSources, getMoveTargets, getTotalMoney, sumMoney } from "@/lib/money";
import { getCounts } from "@/lib/selectors";
import { account } from "../relations/fixtures";
import { vaultState } from "../dashboard/fixtures";

const holding = (id: string, kind: Holding["kind"], amount: number): Holding => ({ id, kind, name: id, amount });

const state = vaultState(
  { bankAccounts: [account("a1", { balance: 1000.1 }), account("a2", { balance: 200.2 }), account("a3", { balance: undefined })] },
  {
    holdings: [
      holding("paytm", "wallet", 50.5),
      holding(CASH_ID, "cash", 300),
      holding("fund", "mutual-fund", 5000),
      holding("share", "stock", 2500.75),
    ],
  }
);

describe("money totals", () => {
  it("totals each category and everything together", () => {
    const categories = getMoneyCategories(state);
    expect(Object.fromEntries(categories.map((category) => [category.id, category.total]))).toEqual({
      bank: 1200.3,
      wallets: 50.5,
      cash: 300,
      investments: 7500.75,
    });
    expect(getTotalMoney(categories)).toBe(9051.55);
  });

  it("is zero for an empty vault", () => {
    expect(getTotalMoney(getMoneyCategories(vaultState()))).toBe(0);
  });

  it("adds paise without floating point drift", () => {
    expect(sumMoney([0.1, 0.2])).toBe(0.3);
    expect(sumMoney(Array.from({ length: 1000 }, () => 0.01))).toBe(10);
  });

  it("counts every item exactly once", () => {
    const ids = getMoneyCategories(state).flatMap((category) => category.entries.map((entry) => entry.id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(7);
  });

  it("counts holdings for navigation and leaves the overview uncounted", () => {
    expect(getCounts(state)["/investments-wallets"]).toBe(4);
    expect(getCounts(state)["/money"]).toBeUndefined();
  });
});

describe("moving money", () => {
  it("offers only sources with money, and cash as a destination before any is added", () => {
    const noCash = { ...state, holdings: [holding("empty", "wallet", 0)] };
    expect(getMoveSources(noCash).map((entry) => entry.id)).toEqual(["a1", "a2"]);
    expect(getMoveTargets(noCash).map((entry) => entry.id)).toEqual(["a1", "a2", "a3", "empty", CASH_ID]);
    expect(getMoveTargets(state).filter((entry) => entry.id === CASH_ID)).toHaveLength(1);
  });

  it("never allows more than the source has", () => {
    const cash = getMoveTargets(state).find((entry) => entry.id === CASH_ID)!;
    expect(canMove(cash, 300)).toBe(true);
    expect(canMove(cash, 300.01)).toBe(false);
    expect(canMove(cash, 0)).toBe(false);
  });
});
