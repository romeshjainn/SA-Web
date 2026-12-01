import { templateParser } from "@/lib/sms/parsers/shared";

export const axisParser = templateParser("axis", [
  {
    kind: "account",
    direction: "debit",
    pattern: "{AMT} debited (?:from )?A\\/c no\\.? {TAIL}(?:.*?UPI\\/P2[AM]\\/\\d+\\/(.+?)(?: Not you|\\/|$))?",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
  {
    kind: "account",
    direction: "credit",
    pattern: "{AMT} credited (?:to )?A\\/c no\\.? {TAIL}",
    groups: { amount: 1, tail: 2 },
  },
  {
    kind: "credit-card",
    direction: "credit",
    pattern: "payment of {AMT} (?:has been |was )?received (?:towards|on|for) your Axis Bank Credit Card (?:no\\.? |ending )?{TAIL}",
    groups: { amount: 1, tail: 2 },
  },
  {
    kind: "card",
    direction: "debit",
    pattern: "Spent {AMT} (?:on )?Axis Bank (?:Credit |Debit )?Card no\\.? {TAIL} {DATE}(?:[ ,]+[0-9:]+)?(?: IST)? (.+?) Avl",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
]);
