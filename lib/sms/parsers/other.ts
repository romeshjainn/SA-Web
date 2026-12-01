import type { SmsDirection, SmsDraft, SmsTargetKind } from "@/lib/sms/types";
import { isPromotion } from "@/lib/sms/classify";
import { AMOUNT, TAIL, toAmount, withBalances } from "@/lib/sms/parsers/shared";

const LABEL_GAP = "\\.?\\s*(?:(?:no|number|ending|with|in|is|your)\\b\\.?:?\\s*)*";
const accountTail = new RegExp(`\\b(?:a\\/c|ac|acct?|account)${LABEL_GAP}${TAIL}`, "i");
const cardTail = new RegExp(`\\bcard${LABEL_GAP}${TAIL}`, "i");
const amounts = new RegExp(AMOUNT, "gi");
const NOT_TRANSACTED = /(?:\bbal(?:ance)?|\blmt|\blimit|outstanding|\bo\/s|\bdue)\b[^0-9]{0,30}$/i;
const DEBIT = /\b(?:debited|spent|withdrawn|sent|paid|purchase|deducted|charged)\b/i;
const CREDIT = /\b(?:credited|received|deposited|refunded|reversed)\b/i;
const FOREIGN = /\b(?:USD|EUR|GBP|AED|SGD|AUD|CAD|JPY|THB)\s*[0-9]/i;

function targetOf(text: string): { kind: SmsTargetKind; tail: string; index: number } | null {
  const account = accountTail.exec(text);
  const card = cardTail.exec(text);
  if (account && !(card && /credit card/i.test(text))) return { kind: "account", tail: account[1].slice(-6), index: account.index };
  if (!card) return null;
  const kind = /credit card/i.test(text) ? "credit-card" : /debit card/i.test(text) ? "debit-card" : "card";
  return { kind, tail: card[1].slice(-6), index: card.index };
}

function directionOf(text: string, targetIndex: number): SmsDirection | undefined {
  const debit = DEBIT.exec(text)?.index ?? -1;
  const credit = CREDIT.exec(text)?.index ?? -1;
  if (debit < 0 && credit < 0) return undefined;
  if (credit < 0) return "debit";
  if (debit < 0) return "credit";
  if (targetIndex > Math.max(debit, credit)) return undefined;
  return debit < credit ? "debit" : "credit";
}

export function parseGeneric(text: string): SmsDraft | null {
  if (isPromotion(text)) return null;
  const target = targetOf(text);
  if (!target) return null;
  const direction = directionOf(text, target.index);
  const transacted = [...text.matchAll(amounts)].find((match) => !NOT_TRANSACTED.test(text.slice(0, match.index)));
  const amount = FOREIGN.test(text) ? undefined : toAmount(transacted?.[1]);
  const draft = withBalances({ kind: target.kind, tail: target.tail, ...(direction && amount !== undefined && { direction, amount }) }, text);
  const known = [draft.balance, draft.outstanding, draft.availableLimit].some((value) => value !== undefined);
  return draft.direction || known ? draft : null;
}
