import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseSms } from "@/lib/sms/parsers";
import { issuerOfSender, smsIssuers } from "@/lib/sms/senders";
import type { ParsedSms } from "@/lib/sms/types";
import { NOW, sms } from "./fixtures";

const cases: [string, string, string, Partial<ParsedSms>][] = [
  [
    "HDFC UPI sent",
    "VM-HDFCBK-S",
    "Sent Rs.500.00\nFrom HDFC Bank A/C *1234\nTo Corner Store\nOn 01/12/26\nRef 634512345678\nNot You? Call 18002586161/SMS BLOCK UPI to 7308080808",
    { issuer: "hdfc", kind: "account", tail: "1234", direction: "debit", amount: 500, merchant: "Corner Store", reference: "634512345678" },
  ],
  [
    "HDFC debit to VPA",
    "AD-HDFCBK",
    "HDFC Bank: Rs 1,250.50 debited from a/c **1234 on 01-12-26 to VPA shop@okaxis (UPI Ref No 634500001111). Not you? Call on 18002586161",
    { kind: "account", tail: "1234", direction: "debit", amount: 1250.5, reference: "634500001111", merchant: "shop@okaxis" },
  ],
  [
    "HDFC NEFT credit with balance and clearing note",
    "VM-HDFCBK",
    "Update! INR 75,000.00 deposited in HDFC Bank A/c XX1234 on 30-NOV-26 for NEFT Cr-CITI0000004-ACME-N334260123456789. Avl bal INR 1,20,345.67. Cheque deposits in A/C are subject to clearing",
    { kind: "account", tail: "1234", direction: "credit", amount: 75000, balance: 120345.67 },
  ],
  [
    "HDFC card spend",
    "VM-HDFCBK",
    "Spent Rs.899 On HDFC Bank Card 4821 At AMAZON PAY On 2026-12-01:11:05:22.Not You? To Block+Reissue Call 18002586161",
    { kind: "card", tail: "4821", direction: "debit", amount: 899, merchant: "AMAZON PAY", at: Date.parse("2026-12-01T11:05:22+05:30") },
  ],
  [
    "SBI UPI debit without a currency symbol",
    "JD-SBIUPI-S",
    "Dear UPI user A/C X1234 debited by 500.0 on date 01Dec26 trf to RAVI KUMAR Refno 633412345678. If not u? call 1800111109. -SBI",
    { issuer: "sbi", kind: "account", tail: "1234", direction: "debit", amount: 500, merchant: "RAVI KUMAR", reference: "633412345678" },
  ],
  [
    "SBI credit",
    "VM-SBIINB",
    "Dear SBI User, your A/c X1234-credited by Rs.2,000 on 01Dec26 transfer from ASHA Ref No 633412340000 -SBI",
    { kind: "account", tail: "1234", direction: "credit", amount: 2000, reference: "633412340000" },
  ],
  [
    "SBI card payment received",
    "VM-SBICRD",
    "We have received payment of Rs.3,000.00 via UPI & the same has been credited to your SBI Credit Card ending with 4821. Your available limit is Rs.97,000.00.",
    { kind: "credit-card", tail: "4821", direction: "credit", amount: 3000, availableLimit: 97000 },
  ],
  [
    "ICICI debit that also names a credited payee",
    "AX-ICICIT-S",
    "ICICI Bank Acct XX123 debited for Rs 240.00 on 01-Dec-26; METRO CARD credited. UPI:633499990000. Call 18002662 for dispute.",
    { issuer: "icici", kind: "account", tail: "123", direction: "debit", amount: 240, merchant: "METRO CARD", reference: "633499990000" },
  ],
  [
    "ICICI card spend with limit",
    "AX-ICICIT",
    "INR 1,499.00 spent using ICICI Bank Card XX4821 on 01-Dec-26 on FLIPKART. Avl Limit: INR 1,48,501.00. If not you, call 1800 2662/SMS BLOCK 4821 to 9215676766.",
    { kind: "card", tail: "4821", direction: "debit", amount: 1499, merchant: "FLIPKART", availableLimit: 148501 },
  ],
  [
    "Axis UPI debit with time",
    "VM-AXISBK",
    "INR 350.00 debited\nA/c no. XX1234\n01-12-26, 10:20:30\nUPI/P2M/633412341234/GREEN CAFE\nNot you? SMS BLOCKUPI Cust ID to 919951860002\nAxis Bank",
    { issuer: "axis", tail: "1234", direction: "debit", amount: 350, reference: "633412341234", at: Date.parse("2026-12-01T10:20:30+05:30") },
  ],
  [
    "Axis card spend",
    "VM-AXISBK",
    "Spent INR 2,310 Axis Bank Card no. XX4821 01-12-26 10:20:30 IST BIG BAZAAR Avl Limit: INR 45,000.50 Not you? SMS BLOCK 4821 to 919951860002",
    { kind: "card", tail: "4821", direction: "debit", amount: 2310, merchant: "BIG BAZAAR", availableLimit: 45000.5 },
  ],
  [
    "Kotak received",
    "VM-KOTAKB",
    "Received Rs.900.00 in your Kotak Bank AC X1234 from asha@okicici on 01-12-26.UPI Ref:633400005555.",
    { issuer: "kotak", tail: "1234", direction: "credit", amount: 900, merchant: "asha@okicici", reference: "633400005555" },
  ],
  [
    "another bank through the generic parser",
    "VM-CANBNK",
    "An amount of INR 1,000.00 has been DEBITED to your account XXX1234 on 01/12/2026. Total Avail.bal INR 9,500.00. - Canara Bank",
    { issuer: "canara", kind: "account", tail: "1234", direction: "debit", amount: 1000, balance: 9500 },
  ],
  [
    "credit card outstanding",
    "VM-IDFCFB",
    "INR 500.00 spent on your IDFC FIRST Bank Credit Card ending XX4821 at CAFE on 01 DEC 2026. Total outstanding: INR 12,500.00. Avbl Limit: INR 87,500.00",
    { kind: "credit-card", tail: "4821", direction: "debit", amount: 500, outstanding: 12500, availableLimit: 87500 },
  ],
];

describe("parseSms", () => {
  it.each(cases)("%s", (_name, address, body, expected) => {
    expect(parseSms(sms(address, body))).toMatchObject(expected);
  });

  it("dates an as-on balance to the end of that day", () => {
    const parsed = parseSms(sms("VM-HDFCBK", "Available Bal in HDFC Bank A/c XX1234 as on yesterday:30-NOV-26 is INR 55,000.00. Cheques are subject to clearing."));
    expect(parsed).toMatchObject({ kind: "account", tail: "1234", balance: 55000, at: Date.parse("2026-12-01T00:00:00+05:30") - 1 });
    expect(parsed?.direction).toBeUndefined();
  });

  it("keeps the limit but not the amount of a foreign currency spend", () => {
    const parsed = parseSms(sms("VM-RBLBNK", "USD 12.00 spent on your RBL Bank Credit Card XX4821 at APP. Avl limit INR 40,000.00"));
    expect(parsed).toMatchObject({ availableLimit: 40000 });
    expect(parsed?.amount).toBeUndefined();
  });

  it("ignores minimum, average and overdrawn balances", () => {
    expect(parseSms(sms("VM-PNBSMS", "Rs.50.00 debited from A/c XX1234. Min balance Rs 2,000.00 required."))?.balance).toBeUndefined();
    expect(parseSms(sms("VM-PNBSMS", "Rs.50.00 debited from A/c XX1234. Avl bal Rs 200.00 DR"))?.balance).toBeUndefined();
  });

  it.each([
    ["OTP", "VM-HDFCBK", "123456 is your OTP for Rs 500.00 debited from a/c XX1234. Do not share it."],
    ["declined", "VM-HDFCBK", "Your txn of Rs.500 on HDFC Bank Card 4821 was declined due to insufficient funds"],
    ["upcoming autopay", "VM-HDFCBK", "Rs.199 will be debited from HDFC Bank A/c XX1234 on 05-12-26 for NETFLIX"],
    ["collect request", "VM-SBIUPI", "ASHA has requested money Rs 500 from your A/C X1234 debited"],
    ["statement", "VM-ICICIT", "ICICI Bank Credit Card XX4821 statement is ready. Total amount due Rs 5,000.00, min due Rs 250.00"],
    ["beneficiary confirmation", "VM-HDFCBK", "Your NEFT txn N334260123456789 for Rs 500.00 from A/c XX1234 has been credited to the beneficiary account"],
    ["promotion", "VM-CANBNK", "Pre-approved personal loan of Rs 5,00,000 credited to A/c XX1234 in minutes. Apply now"],
    ["promotional header", "VM-HDFCBK-P", "Rs.500.00 debited from a/c XX1234"],
    ["personal number", "+919812345678", "Rs.500.00 debited from a/c XX1234"],
    ["insurance arm", "VM-HDFCLI", "Rs.500.00 debited from a/c XX1234"],
  ])("ignores %s", (_name, address, body) => {
    expect(parseSms(sms(address, body))).toBeNull();
  });

  it("keeps transactions that carry a safety warning", () => {
    expect(parseSms(sms("VM-HDFCBK", "Rs.500.00 debited from a/c XX1234. Never share OTP with anyone."))).toMatchObject({ amount: 500 });
  });

  it("falls back to the received time when the stated time is implausible", () => {
    expect(parseSms(sms("VM-PNBSMS", "Rs.5.00 debited from A/c XX1234 on 01-12-25 10:00:00"))?.at).toBe(NOW);
  });
});

describe("senders", () => {
  it("uses the same header list as the native filter", () => {
    const java = readFileSync("android/app/src/main/java/com/vault/personal/BankSmsFilter.java", "utf8");
    const block = /SENDER_PREFIXES = \{([\s\S]*?)\};/.exec(java)?.[1] ?? "";
    const native = Array.from(block.matchAll(/"([A-Z]+)"/g), ([, prefix]) => prefix);
    expect(native.sort()).toEqual(smsIssuers.flatMap(({ prefixes }) => prefixes).sort());
  });

  it("recognises headers in any case", () => {
    expect(issuerOfSender("jd-sbiupi-t")?.id).toBe("sbi");
    expect(issuerOfSender("VM-SWIGGY")).toBeNull();
  });
});
