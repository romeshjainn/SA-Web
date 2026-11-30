import { describe, expect, it } from "vitest";
import {
  canAddTag,
  charCount,
  formatMoney,
  formatMoneyInput,
  isIsoDate,
  moneyToInput,
  normalizeTags,
  parseDayOfMonth,
  parseMoney,
  reformatWithCaret,
  formatCardNumber,
  formatCardExpiryInput,
  sanitizeMoneyInput,
  TEXT_LIMITS,
  validateCustomField,
  validateDate,
  validateDateOfBirth,
  validateDayOfMonth,
  validateExpiryAfterIssue,
  validateExpiryDate,
  validateIssueDate,
  validateLength,
  validateMoney,
  validateNotes,
  validateTag,
  validateTags,
  validateTitle,
} from "@/lib/validation";

describe("money", () => {
  it.each([
    ["25000", 25000],
    ["25,000", 25000],
    ["1,23,456.50", 123456.5],
    ["₹ 1,000", 1000],
    ["Rs. 500.5", 500.5],
    ["INR 99", 99],
    [".5", 0.5],
    ["0", 0],
    ["10.", 10],
  ])("parses %s", (value, amount) => {
    expect(parseMoney(value)).toBe(amount);
    expect(validateMoney(value)).toBeNull();
  });

  it("rejects negatives, extra decimals and junk", () => {
    expect(validateMoney("-500")).toBe("Amount can't be negative");
    expect(validateMoney("10.555")).toBe("Use at most 2 decimal places");
    expect(validateMoney("1.2.3")).toBe("Enter an amount in numbers, like 25,000");
    expect(validateMoney("abc")).toBe("Enter an amount in numbers, like 25,000");
    expect(validateMoney("1e5")).toBe("Enter an amount in numbers, like 25,000");
    expect(validateMoney(".")).toBe("Enter an amount in numbers, like 25,000");
    expect(validateMoney("5000", { max: 1000 })).toMatch(/^Amount can't be more than/);
    expect(validateMoney("", { required: true })).toBe("Enter an amount");
    expect(parseMoney("-500")).toBeUndefined();
    expect(parseMoney("10.555")).toBeUndefined();
    expect(parseMoney("")).toBeUndefined();
    expect(parseMoney("9999999999999")).toBeUndefined();
  });

  it("formats INR", () => {
    expect(formatMoney(123456.5)).toBe("₹1,23,456.50");
    expect(formatMoneyInput("123456.5")).toBe("1,23,456.50");
    expect(formatMoneyInput("1234567")).toBe("12,34,567");
    expect(formatMoneyInput("abc")).toBe("abc");
    expect(moneyToInput(undefined)).toBe("");
    expect(moneyToInput(250000)).toBe("2,50,000");
    expect(sanitizeMoneyInput("₹ -1,000.5x")).toBe("1,000.5");
  });
});

describe("dates", () => {
  const today = "2026-11-28";

  it("checks real calendar dates", () => {
    expect(isIsoDate("2024-02-29")).toBe(true);
    expect(isIsoDate("2023-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("2026-1-01")).toBe(false);
    expect(isIsoDate("2026-11-28T00:00:00Z")).toBe(false);
    expect(validateDate("31/12/2026")).toBe("Enter a valid date");
  });

  it("validates issue dates and DOB against today", () => {
    expect(validateIssueDate("2026-11-28", { today })).toBeNull();
    expect(validateIssueDate("2026-11-29", { today })).toBe("The issue date can't be in the future");
    expect(validateIssueDate("1899-12-31", { today })).toBe("The issue date looks too far in the past");
    expect(validateDateOfBirth("1990-05-01", { today })).toBeNull();
    expect(validateDateOfBirth("2027-01-01", { today })).toBe("The date of birth can't be in the future");
    expect(validateDateOfBirth("1890-01-01", { today })).toBe("The date of birth looks too far in the past");
    expect(validateDateOfBirth("", { required: true })).toBe("Enter the date of birth");
  });

  it("requires expiry after issue", () => {
    expect(validateExpiryAfterIssue("2030-01-01", "2020-01-01")).toBeNull();
    expect(validateExpiryAfterIssue("2020-01-01", "2020-01-01")).toBe("Expiry date must be after the issue date");
    expect(validateExpiryAfterIssue("2019-01-01", "2020-01-01")).toBe("Expiry date must be after the issue date");
    expect(validateExpiryAfterIssue("2019-01-01", undefined)).toBeNull();
    expect(validateExpiryDate("2019-01-01", { issuedOn: "2020-01-01" })).toBe("Expiry date must be after the issue date");
    expect(validateExpiryDate("2019-01-01")).toBeNull();
    expect(validateExpiryDate("2301-01-01")).toBe("The expiry date looks too far in the future");
    expect(validateExpiryDate("2019-02-30")).toBe("Enter a valid expiry date");
  });

  it("validates day of month", () => {
    expect(validateDayOfMonth(1)).toBeNull();
    expect(validateDayOfMonth("31")).toBeNull();
    expect(validateDayOfMonth(0)).toBe("Day must be between 1 and 31");
    expect(validateDayOfMonth("32")).toBe("Day must be between 1 and 31");
    expect(validateDayOfMonth("1.5")).toBe("Day must be between 1 and 31");
    expect(validateDayOfMonth(undefined, { required: true })).toBe("Choose a day of the month");
    expect(validateDayOfMonth("")).toBeNull();
    expect(parseDayOfMonth(" 05 ")).toBe(5);
    expect(parseDayOfMonth("x")).toBeUndefined();
  });
});

describe("text limits", () => {
  it("limits titles and notes", () => {
    expect(validateTitle("Passport")).toBeNull();
    expect(validateTitle("")).toBe("Enter a title");
    expect(validateTitle("", { required: false })).toBeNull();
    expect(validateTitle("a".repeat(120))).toBeNull();
    expect(validateTitle("a".repeat(121))).toBe("Keep it to 120 characters or fewer (now 121)");
    expect(validateNotes("a".repeat(TEXT_LIMITS.notes))).toBeNull();
    expect(validateNotes("a".repeat(TEXT_LIMITS.notes + 1))).toBe("Keep it to 20,000 characters or fewer (now 20,001)");
  });

  it("counts code points, not UTF-16 units", () => {
    expect(charCount("🔒🔒")).toBe(2);
    expect(validateLength("🔒".repeat(60), 60)).toBeNull();
  });

  it("validates custom fields", () => {
    expect(validateCustomField({ label: "Branch code", value: "0042" })).toEqual({});
    expect(validateCustomField({ label: "", value: "" })).toEqual({});
    expect(validateCustomField({ label: " ", value: "x" })).toEqual({ label: "Add a label for this field" });
    expect(validateCustomField({ label: "a".repeat(61), value: "b".repeat(501) })).toEqual({
      label: "Keep it to 60 characters or fewer (now 61)",
      value: "Keep it to 500 characters or fewer (now 501)",
    });
  });

  it("validates tags", () => {
    expect(normalizeTags(["#Travel", "travel", " tax docs ", ""])).toEqual(["travel", "tax-docs"]);
    expect(validateTag("#")).toBe("Enter a tag");
    expect(validateTag("a".repeat(33))).toBe("Tags can be up to 32 characters");
    expect(validateTags(Array.from({ length: 20 }, (_, i) => `t${i}`))).toBeNull();
    expect(validateTags(Array.from({ length: 21 }, (_, i) => `t${i}`))).toBe("Use up to 20 tags");
    expect(validateTags(["a".repeat(33)])).toBe("Tags can be up to 32 characters");
    expect(canAddTag(["travel"], "#Travel")).toBe("That tag is already added");
    expect(canAddTag(Array.from({ length: 20 }, (_, i) => `t${i}`), "new")).toBe("Use up to 20 tags");
    expect(canAddTag([], "new")).toBeNull();
  });
});

describe("reformatWithCaret", () => {
  const digit = (char: string) => /\d/.test(char);

  it("keeps the caret after typed digits mid-string", () => {
    expect(reformatWithCaret("4111 1111", "41191 1111", 4, formatCardNumber, digit)).toEqual({ value: "4119 1111 1", caret: 4 });
    expect(reformatWithCaret("4111 111", "4111 1111", 9, formatCardNumber, digit)).toEqual({ value: "4111 1111", caret: 9 });
    expect(reformatWithCaret("4111", "41111", 5, formatCardNumber, digit)).toEqual({ value: "4111 1", caret: 6 });
  });

  it("backspace over a separator deletes the digit before it", () => {
    expect(reformatWithCaret("1234 5678", "12345678", 4, formatCardNumber, digit)).toEqual({ value: "1235 678", caret: 3 });
  });

  it("forward delete over a separator deletes the digit after it", () => {
    expect(reformatWithCaret("1234 5678", "12345678", 4, formatCardNumber, digit, "forward")).toEqual({ value: "1234 678", caret: 4 });
  });

  it("puts the caret at the end when typing at the end, even if format adds characters", () => {
    expect(reformatWithCaret("", "4", 1, formatCardExpiryInput, digit)).toEqual({ value: "04", caret: 2 });
    expect(reformatWithCaret("08", "082", 3, formatCardExpiryInput, digit)).toEqual({ value: "08/2", caret: 4 });
  });

  it("handles pastes with junk", () => {
    expect(reformatWithCaret("", "4111-1111-1111-1111", 19, formatCardNumber, digit)).toEqual({ value: "4111 1111 1111 1111", caret: 19 });
  });
});
