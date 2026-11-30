import { describe, expect, it } from "vitest";
import {
  aadhaarField,
  accountNumberField,
  formatAadhaar,
  formatDrivingLicence,
  ifscBankCode,
  ifscField,
  maskAadhaar,
  normalizeAadhaar,
  normalizeAccountNumber,
  normalizeDrivingLicence,
  normalizeIfsc,
  normalizeMicr,
  normalizePan,
  normalizePassport,
  normalizeSwift,
  normalizeUpiId,
  normalizeVoterId,
  validateAadhaar,
  validateAccountNumber,
  validateDrivingLicence,
  validateIfsc,
  validateMicr,
  validatePan,
  validatePassport,
  validateSwift,
  validateUpiId,
  validateVoterId,
  verhoeffCheckDigit,
  verhoeffValid,
} from "@/lib/validation";

describe("IFSC", () => {
  it("accepts and uppercases valid codes", () => {
    expect(validateIfsc("HDFC0001234")).toBeNull();
    expect(validateIfsc(" sbin0 012345 ")).toBeNull();
    expect(validateIfsc("KKBK0ABC123")).toBeNull();
    expect(normalizeIfsc(" sbin0 012345 ")).toBe("SBIN0012345");
    expect(ifscBankCode("utib0000123")).toBe("UTIB");
    expect(ifscBankCode("bad")).toBeNull();
  });

  it("gives specific errors", () => {
    expect(validateIfsc("HDFC000123")).toBe("IFSC is 11 characters, like HDFC0001234");
    expect(validateIfsc("HDFC1001234")).toBe("The 5th character of an IFSC is always 0");
    expect(validateIfsc("HD1C0001234")).toBe("IFSC starts with 4 letters for the bank, like HDFC");
    expect(validateIfsc("HDFC0_01234")).toBe("IFSC has only letters and digits");
    expect(validateIfsc("")).toBeNull();
    expect(validateIfsc("", { required: true })).toBe("Enter the IFSC");
  });

  it("exposes uppercase code input metadata", () => {
    expect(ifscField.input).toMatchObject({ maxLength: 11, autoCapitalize: "characters", spellCheck: false, type: "text" });
  });
});

describe("MICR, SWIFT and UPI", () => {
  it("validates MICR", () => {
    expect(validateMicr("400240015")).toBeNull();
    expect(validateMicr("400 240 015")).toBeNull();
    expect(normalizeMicr("400 240 015")).toBe("400240015");
    expect(validateMicr("40024001")).toBe("MICR code is 9 digits");
    expect(validateMicr("40024001A")).toBe("MICR code is 9 digits");
  });

  it("validates SWIFT / BIC", () => {
    expect(validateSwift("HDFCINBB")).toBeNull();
    expect(validateSwift("hdfcinbbxxx")).toBeNull();
    expect(validateSwift("DEUTDEFF500")).toBeNull();
    expect(normalizeSwift("hdfc inbb")).toBe("HDFCINBB");
    expect(validateSwift("HDFCINB")).toBe("SWIFT / BIC is 8 or 11 characters, like HDFCINBB");
    expect(validateSwift("HDFC1NBBXXX")).toBe("Enter a valid SWIFT / BIC code, like HDFCINBBXXX");
    expect(validateSwift("1DFCINBB")).toBe("Enter a valid SWIFT / BIC code, like HDFCINBBXXX");
  });

  it("validates UPI ids", () => {
    expect(validateUpiId("name@okhdfcbank")).toBeNull();
    expect(validateUpiId("9876543210@ybl")).toBeNull();
    expect(validateUpiId("first.last-1_x@paytm")).toBeNull();
    expect(normalizeUpiId(" Name@OKSBI ")).toBe("name@oksbi");
    expect(validateUpiId("name")).toBe("Enter a UPI ID like name@okhdfcbank");
    expect(validateUpiId("name@@ybl")).toBe("Enter a UPI ID like name@okhdfcbank");
    expect(validateUpiId("na me@ybl")).toBe("UPI IDs can't contain spaces");
    expect(validateUpiId("@ybl")).toBe("Enter a UPI ID like name@okhdfcbank");
    expect(validateUpiId("name@1bank")).toBe("Enter a UPI ID like name@okhdfcbank");
    expect(validateUpiId("name@ok.hdfc")).toBe("Enter a UPI ID like name@okhdfcbank");
  });
});

describe("bank account number", () => {
  it("keeps leading zeros as a string", () => {
    expect(normalizeAccountNumber("0012 3456 7890")).toBe("001234567890");
    expect(validateAccountNumber("001234")).toBeNull();
    expect(validateAccountNumber("123456789012345678")).toBeNull();
    expect(validateAccountNumber("0000-1234-5678")).toBeNull();
  });

  it("rejects bad lengths and characters", () => {
    expect(validateAccountNumber("12345")).toBe("Account numbers are 6 to 18 digits");
    expect(validateAccountNumber("1234567890123456789")).toBe("Account numbers are 6 to 18 digits");
    expect(validateAccountNumber("12345A")).toBe("Account numbers contain digits only");
    expect(validateAccountNumber("1.5e10")).toBe("Account numbers contain digits only");
    expect(validateAccountNumber("", { required: true })).toBe("Enter the account number");
    expect(accountNumberField.input.inputMode).toBe("numeric");
  });
});

describe("PAN", () => {
  it("validates structure and entity letter", () => {
    expect(validatePan("ABCPE1234F")).toBeNull();
    expect(validatePan(" abcpe 1234 f ")).toBeNull();
    expect(normalizePan("abcpe1234f")).toBe("ABCPE1234F");
    expect(validatePan("ABCDE1234F")).toBe("The 4th letter of a PAN must be one of A, B, C, F, G, H, J, L, P or T");
    expect(validatePan("ABCP1234F")).toMatch(/^PAN is 10 characters/);
    expect(validatePan("ABCPE12345")).toMatch(/^PAN is 10 characters/);
    expect(validatePan("", { required: true })).toBe("Enter the PAN");
  });
});

describe("Aadhaar", () => {
  const base = "23412341234";
  const valid = `${base}${verhoeffCheckDigit(base)}`;

  it("implements Verhoeff", () => {
    expect(verhoeffCheckDigit("236")).toBe("3");
    expect(verhoeffValid("2363")).toBe(true);
    expect(verhoeffValid("2364")).toBe(false);
    expect(verhoeffCheckDigit("142857")).toBe("0");
    expect(verhoeffValid("1428570")).toBe(true);
    expect(verhoeffValid("12a")).toBe(false);
  });

  it("accepts numbers with a valid checksum", () => {
    expect(validateAadhaar(valid)).toBeNull();
    expect(validateAadhaar(formatAadhaar(valid))).toBeNull();
    expect(normalizeAadhaar("2341 2341-2346")).toBe("234123412346");
  });

  it("rejects typos, transpositions and bad shapes", () => {
    const typo = `${valid.slice(0, 11)}${(Number(valid[11]) + 1) % 10}`;
    const swapped = `${valid.slice(0, 3)}${valid[4]}${valid[3]}${valid.slice(5)}`;
    expect(validateAadhaar(typo)).toBe("That Aadhaar number isn't valid. Check for a typo");
    if (swapped !== valid) expect(validateAadhaar(swapped)).toBe("That Aadhaar number isn't valid. Check for a typo");
    expect(validateAadhaar("12345678901")).toBe("Aadhaar is 12 digits");
    expect(validateAadhaar("1234 5678 901X")).toBe("Aadhaar numbers contain digits only");
    const leadingOne = `1${base.slice(1)}`;
    expect(validateAadhaar(`${leadingOne}${verhoeffCheckDigit(leadingOne)}`)).toBe("Aadhaar numbers don't start with 0 or 1");
    expect(validateAadhaar("", { required: true })).toBe("Enter the Aadhaar number");
  });

  it("formats and masks for display", () => {
    expect(formatAadhaar("234123412346")).toBe("2341 2341 2346");
    expect(formatAadhaar("2341a2341")).toBe("2341 2341");
    expect(maskAadhaar("2341 2341 2346")).toBe("•••• •••• 2346");
    expect(maskAadhaar("")).toBe("•••• •••• ••••");
    expect(aadhaarField.input).toMatchObject({ inputMode: "numeric", maxLength: 14 });
  });
});

describe("passport, driving licence and voter id", () => {
  it("validates Indian passports", () => {
    expect(validatePassport("K1234567")).toBeNull();
    expect(validatePassport("k 1234567")).toBeNull();
    expect(normalizePassport("k1234567")).toBe("K1234567");
    expect(validatePassport("K123456")).toBe("Indian passport numbers are 1 letter and 7 digits, like K1234567");
    expect(validatePassport("12345678")).toBe("Indian passport numbers are 1 letter and 7 digits, like K1234567");
  });

  it("validates driving licences", () => {
    expect(validateDrivingLicence("MH14 20110062821", { currentYear: 2026 })).toBeNull();
    expect(validateDrivingLicence("dl-0420110149646", { currentYear: 2026 })).toBeNull();
    expect(validateDrivingLicence("KA01/1999/0012345", { currentYear: 2026 })).toBeNull();
    expect(validateDrivingLicence("TN01X2008000123")).toBeNull();
    expect(normalizeDrivingLicence("mh-14 2011 0062821")).toBe("MH1420110062821");
    expect(formatDrivingLicence("MH1420110062821")).toBe("MH14 20110062821");
    expect(validateDrivingLicence("XX1420110062821")).toBe("Licence numbers start with a state code, like MH or DL");
    expect(validateDrivingLicence("MH14")).toBe("Licence numbers are usually 15 characters, like MH14 20110062821");
    expect(validateDrivingLicence("MH1430110062821", { currentYear: 2026 })).toBe("The issue year in this licence number doesn't look right");
    expect(validateDrivingLicence("MH1420310062821", { currentYear: 2026 })).toBe("The issue year in this licence number doesn't look right");
    expect(validateDrivingLicence("MH14_2011", { currentYear: 2026 })).toBe("Licence numbers have only letters and digits");
  });

  it("validates voter ids", () => {
    expect(validateVoterId("ABC1234567")).toBeNull();
    expect(validateVoterId("abc 123 4567")).toBeNull();
    expect(normalizeVoterId("abc/1234567")).toBe("ABC1234567");
    expect(validateVoterId("AB12345678")).toBe("Voter ID (EPIC) is 3 letters and 7 digits, like ABC1234567");
    expect(validateVoterId("", { required: true })).toBe("Enter the voter ID (EPIC) number");
  });
});
