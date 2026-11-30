import { describe, expect, it } from "vitest";
import {
  BANK_DRAFT_ORDER,
  ifscMismatch,
  validateBankAccountDraft,
  type BankAccountDraft,
} from "@/lib/banks";
import {
  detectNetwork,
  formatCardNumber,
  getCardExpiry,
  isValidExpiry,
  networkLabels,
  networkShortLabels,
  validateCardBasics,
  validateCustomFields,
} from "@/lib/cards";
import { billingWarning } from "@/lib/credit-cards";

const TODAY = "2026-11-29";

function draft(extra: Partial<BankAccountDraft> = {}): BankAccountDraft {
  const blank = Object.fromEntries(BANK_DRAFT_ORDER.map((key) => [key, ""])) as BankAccountDraft;
  return { ...blank, holder: "Test Holder", accountNumber: "50100012345678", ifsc: "HDFC0001234", ...extra };
}

describe("card helpers", () => {
  it("detects every network including American Express", () => {
    expect(detectNetwork("4111 1111")).toBe("visa");
    expect(detectNetwork("2221")).toBe("mastercard");
    expect(detectNetwork("6521")).toBe("rupay");
    expect(detectNetwork("3782")).toBe("amex");
    expect(detectNetwork("9999")).toBeNull();
    expect(networkLabels.amex).toBe("American Express");
    expect(networkShortLabels.amex).toBe("Amex");
  });

  it("formats Amex 4-6-5 and keeps 19-digit Visa numbers", () => {
    expect(formatCardNumber("378282246310005")).toBe("3782 822463 10005");
    expect(formatCardNumber("4000000000000000006")).toBe("4000 0000 0000 0000 006");
  });

  it("accepts only well-formed MM/YY expiries for display", () => {
    expect(isValidExpiry("08/29")).toBe(true);
    expect(isValidExpiry("13/29")).toBe(false);
    expect(isValidExpiry("8/29")).toBe(false);
    expect(isValidExpiry("")).toBe(false);
  });

  it("rejects a Luhn-invalid or expired card when it is new", () => {
    expect(validateCardBasics({ number: "4111 1111 1111 1112", expiry: "12/30" }, undefined, TODAY).number).toMatch(/valid/);
    expect(validateCardBasics({ number: "", expiry: "" }, undefined, TODAY)).toEqual({
      number: "Enter the card number",
      expiry: "Enter the expiry date",
    });
    expect(validateCardBasics({ number: "4111111111111111", expiry: "01/25" }, undefined, TODAY).expiry).toBe("This card has expired");
    expect(validateCardBasics({ number: "378282246310005", expiry: "12/30" }, undefined, TODAY)).toEqual({});
  });

  it("lets a saved expired card be edited without forcing a new expiry", () => {
    const saved = { number: "4111111111111111", expiry: "01/25" };
    expect(validateCardBasics({ ...saved }, saved, TODAY)).toEqual({});
    expect(validateCardBasics({ ...saved, expiry: "02/25" }, saved, TODAY).expiry).toBe("This card has expired");
  });

  it("keeps a saved number that predates the Luhn check but validates a changed one", () => {
    const saved = { number: "1234567812345678", expiry: "12/30" };
    expect(validateCardBasics({ ...saved, number: "1234 5678 1234 5678" }, saved, TODAY)).toEqual({});
    expect(validateCardBasics({ ...saved, number: "1234567812345679" }, saved, TODAY).number).toBeTruthy();
  });

  it("labels expired and expiring cards", () => {
    expect(getCardExpiry("10/26", TODAY)).toEqual({ tone: "expired", label: "Expired" });
    expect(getCardExpiry("11/26", TODAY)?.label).toBe("Expires this month");
    expect(getCardExpiry("01/27", TODAY)?.tone).toBe("soon");
    expect(getCardExpiry("12/29", TODAY)?.tone).toBe("valid");
    expect(getCardExpiry("garbage", TODAY)).toBeNull();
  });

  it("finds the first custom field problem", () => {
    expect(validateCustomFields([{ id: "a", label: "", value: "" }])).toBeNull();
    expect(validateCustomFields([{ id: "a", label: "Helpline", value: "1800" }, { id: "b", label: "", value: "x" }])).toMatchObject({
      index: 1,
      part: "name",
    });
    expect(validateCustomFields([{ id: "a", label: "Note", value: "x".repeat(501) }])).toMatchObject({ index: 0, part: "value" });
  });
});

describe("bank account validation", () => {
  it("accepts a complete account and keeps account numbers as strings", () => {
    expect(validateBankAccountDraft(draft({ accountNumber: "000123" }), "hdfc", TODAY)).toEqual({});
  });

  it("requires holder, account number and IFSC, and a bank name for other banks", () => {
    const errors = validateBankAccountDraft(draft({ holder: " ", accountNumber: "", ifsc: "" }), "other", TODAY);
    expect(Object.keys(errors)).toEqual(["bankName", "holder", "accountNumber", "ifsc"]);
  });

  it("validates account number, IFSC, MICR, SWIFT and UPI formats", () => {
    const errors = validateBankAccountDraft(
      draft({ accountNumber: "12AB45", ifsc: "HDFC1001234", micr: "12345", swift: "HDFC", upiId: "no-at-sign" }),
      "hdfc",
      TODAY
    );
    expect(errors.accountNumber).toBe("Account numbers contain digits only");
    expect(errors.ifsc).toBe("The 5th character of an IFSC is always 0");
    expect(errors.micr).toBe("MICR code is 9 digits");
    expect(errors.swift).toMatch(/8 or 11 characters/);
    expect(errors.upiId).toMatch(/UPI ID/);
  });

  it("accepts lowercase IFSC/SWIFT and spaced account numbers", () => {
    expect(validateBankAccountDraft(draft({ ifsc: "hdfc0001234", swift: "hdfcinbb", accountNumber: "5010 0012 3456" }), "hdfc", TODAY)).toEqual({});
  });

  it("validates balance as money and the opening date", () => {
    expect(validateBankAccountDraft(draft({ balance: "1,23,456.50" }), "hdfc", TODAY)).toEqual({});
    expect(validateBankAccountDraft(draft({ balance: "-5" }), "hdfc", TODAY).balance).toBe("Amount can't be negative");
    expect(validateBankAccountDraft(draft({ balance: "10.555" }), "hdfc", TODAY).balance).toBe("Use at most 2 decimal places");
    expect(validateBankAccountDraft(draft({ openedOn: "2027-01-01" }), "hdfc", TODAY).openedOn).toMatch(/future/);
  });

  it("enforces text limits", () => {
    expect(validateBankAccountDraft(draft({ nickname: "x".repeat(41) }), "hdfc", TODAY).nickname).toMatch(/40 characters/);
  });

  it("flags an IFSC from a different bank", () => {
    expect(ifscMismatch("hdfc", "SBIN0001234")).toBe(true);
    expect(ifscMismatch("hdfc", "hdfc0001234")).toBe(false);
    expect(ifscMismatch("other", "SBIN0001234")).toBe(false);
    expect(ifscMismatch("hdfc", "SBIN")).toBe(false);
  });
});

describe("credit card billing warning", () => {
  it("warns when outstanding exceeds the limit", () => {
    expect(billingWarning({ creditLimit: 1000, outstanding: 1500, minimumDue: 100 })).toMatch(/more than the credit limit/);
  });

  it("warns when minimum due exceeds outstanding", () => {
    expect(billingWarning({ creditLimit: 1000, outstanding: 100, minimumDue: 200 })).toMatch(/more than the outstanding/);
    expect(billingWarning({ creditLimit: 1000, minimumDue: 200 })).toMatch(/outstanding is empty/);
  });

  it("is quiet for consistent or empty amounts", () => {
    expect(billingWarning({ creditLimit: 1000, outstanding: 1000, minimumDue: 1000 })).toBeNull();
    expect(billingWarning({})).toBeNull();
    expect(billingWarning({ creditLimit: 1000, minimumDue: 0 })).toBeNull();
  });
});
