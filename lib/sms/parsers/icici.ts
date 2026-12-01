import { templateParser } from "@/lib/sms/parsers/shared";

export const iciciParser = templateParser("icici", [
  {
    kind: "account",
    direction: "debit",
    pattern: "Acct? {TAIL} (?:has been |is )?debited (?:for|with|by) {AMT}(?: on {DATE})?(?:[;,.& ]+(?:and )?(.+?) credited)?",
    groups: { tail: 1, amount: 2, merchant: 3 },
  },
  {
    kind: "account",
    direction: "credit",
    pattern: "(?:Acct?|A\\/c|Account) {TAIL} (?:has been |is )?credited (?:for|with|by) {AMT}(?:.*? from (.+?)\\. )?",
    groups: { tail: 1, amount: 2, merchant: 3 },
  },
  {
    kind: "credit-card",
    direction: "credit",
    pattern: "payment of {AMT} (?:has been |was )?received (?:on|towards|for) your ICICI Bank Credit Card (?:ending )?(?:Account )?{TAIL}",
    groups: { amount: 1, tail: 2 },
  },
  {
    kind: "card",
    direction: "debit",
    pattern: "{AMT} spent (?:using|on) ICICI Bank (?:Credit |Debit )?Card {TAIL} on {DATE} (?:on|at) (.+?)\\. ",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
]);
