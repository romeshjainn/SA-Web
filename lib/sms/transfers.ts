import type { SmsRecord } from "@/lib/sms/types";
import { sameTarget } from "@/lib/sms/dedupe";
import type { SmsOwners } from "@/lib/sms/match";

const REFERENCE_WINDOW_MS = 3 * 86_400_000;
const PAIR_WINDOW_MS = 30 * 60_000;

function numberOf({ target }: SmsRecord, { bankAccounts, creditCards }: SmsOwners) {
  const number =
    target.type === "bank" ? bankAccounts.find(({ id }) => id === target.id)?.accountNumber : creditCards.find(({ id }) => id === target.id)?.number;
  return number?.replace(/\D/g, "") ?? "";
}

function isPair(debit: SmsRecord, credit: SmsRecord, owners: SmsOwners) {
  if (debit.amount !== credit.amount || sameTarget(debit, credit)) return false;
  const gap = Math.abs(debit.at - credit.at);
  if (debit.reference && credit.reference) return debit.reference === credit.reference && gap <= REFERENCE_WINDOW_MS;
  const named =
    (debit.counterparty && numberOf(credit, owners).endsWith(debit.counterparty)) ||
    (credit.counterparty && numberOf(debit, owners).endsWith(credit.counterparty));
  return Boolean(named) && gap <= PAIR_WINDOW_MS;
}

export function pairTransfers(records: SmsRecord[], owners: SmsOwners): SmsRecord[] {
  const open = records.filter(({ direction, amount, transferId }) => direction && amount && !transferId);
  const debits = open.filter(({ direction, target }) => direction === "debit" && target.type === "bank");
  const credits = open.filter(({ direction }) => direction === "credit");
  const paired = new Map<string, string>();

  for (const debit of debits) {
    const candidates = credits.filter((credit) => isPair(debit, credit, owners));
    if (candidates.length !== 1) continue;
    const [credit] = candidates;
    if (debits.filter((other) => isPair(other, credit, owners)).length !== 1) continue;
    paired.set(debit.fingerprint, debit.fingerprint);
    paired.set(credit.fingerprint, debit.fingerprint);
  }
  return records.map((record) => {
    const transferId = paired.get(record.fingerprint);
    return transferId ? { ...record, transferId } : record;
  });
}
