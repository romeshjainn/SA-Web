import { templateParser } from "@/lib/sms/parsers/shared";

export const hdfcParser = templateParser("hdfc", [
  {
    kind: "account",
    direction: "debit",
    pattern: "Sent {AMT} From HDFC Bank A\\/C\\s*{TAIL} To (.+?) On",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
  {
    kind: "account",
    pattern: "Bal(?:ance)? in (?:HDFC Bank )?A\\/c\\s*{TAIL} as on (?:yesterday:?\\s*)?{DATE} is {AMT}",
    groups: { tail: 1, balance: 2 },
    asOfDate: true,
  },
  {
    kind: "account",
    direction: "debit",
    pattern: "{AMT} (?:has been )?debited from (?:HDFC Bank )?(?:a\\/c\\s*)?{TAIL}(?:.*?\\bto (?:VPA |a\\/c )?(.+?)(?:\\s*\\(|\\. | on ))?",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
  {
    kind: "account",
    direction: "credit",
    pattern:
      "{AMT} (?:has been )?(?:credited|deposited) (?:to|in) (?:HDFC Bank )?A\\/c\\s*{TAIL}(?:.*?\\b(?:from|for|linked to) (?:VPA )?(.+?)(?:\\s*\\(|\\. ))?",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
  {
    kind: "credit-card",
    direction: "credit",
    pattern: "{AMT} (?:has been |was |is )?(?:received|credited)[^.]*?credit card (?:ending )?(?:with )?{TAIL}",
    groups: { amount: 1, tail: 2 },
  },
  {
    kind: "credit-card",
    direction: "debit",
    pattern: "{AMT} spent on (?:your )?HDFC Bank credit card (?:ending )?(?:with )?{TAIL} at (.+?) on",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
  {
    kind: "card",
    direction: "debit",
    pattern: "Spent {AMT} (?:On|From) HDFC Bank (?:Credit |Debit )?Card {TAIL} At (.+?) On",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
]);
