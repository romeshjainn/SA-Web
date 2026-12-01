import { templateParser } from "@/lib/sms/parsers/shared";

export const kotakParser = templateParser("kotak", [
  {
    kind: "account",
    direction: "debit",
    pattern: "Sent {AMT} from Kotak Bank AC {TAIL} to (.+?) on",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
  {
    kind: "account",
    direction: "credit",
    pattern: "Received {AMT} in your Kotak Bank AC {TAIL} from (.+?) on",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
  {
    kind: "credit-card",
    direction: "credit",
    pattern: "payment of {AMT} (?:has been |is |was )?received[^.]*?Kotak[^.]*?Credit Card (?:ending )?{TAIL}",
    groups: { amount: 1, tail: 2 },
  },
  {
    kind: "card",
    direction: "debit",
    pattern: "{AMT} spent (?:on|via) (?:your )?Kotak (?:Bank )?(?:Credit |Debit )?Card {TAIL} at (.+?) on",
    groups: { amount: 1, tail: 2, merchant: 3 },
  },
]);
