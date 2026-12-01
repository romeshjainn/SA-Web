import { templateParser } from "@/lib/sms/parsers/shared";

const PLAIN_AMOUNT = "(?:Rs\\.?|INR)?\\s*([0-9][0-9,]*(?:\\.[0-9]{1,2})?)";

export const sbiParser = templateParser("sbi", [
  {
    kind: "account",
    direction: "debit",
    pattern: `A\\/?C {TAIL}[- ]?(?:has been )?debited (?:by |for |with )?${PLAIN_AMOUNT}(?:.*?trf to (.+?) Ref)?`,
    groups: { tail: 1, amount: 2, merchant: 3 },
  },
  {
    kind: "account",
    direction: "credit",
    pattern: `A\\/?C {TAIL}[- ]?(?:has (?:been )?|is )?(?:a )?credit(?:ed)? (?:by |with |of )?${PLAIN_AMOUNT}(?:.*?(?:transfer|trf) from (.+?) Ref)?`,
    groups: { tail: 1, amount: 2, merchant: 3 },
  },
  {
    kind: "credit-card",
    direction: "credit",
    pattern: "payment of {AMT}.*?credited to your SBI Credit Card (?:ending )?(?:with |in )?{TAIL}",
    groups: { amount: 1, tail: 2 },
  },
  {
    kind: "credit-card",
    direction: "debit",
    pattern: "{AMT} spent on your SBI Credit Card (?:ending )?(?:with |in )?{TAIL} at (.+?) on",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
]);
