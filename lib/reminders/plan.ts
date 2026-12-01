import type { CardReminderSettings, CreditCard } from "@/lib/types";
import { getCardBills, isActiveCard, isOpenBill } from "@/lib/card-bills";
import { dueDateAfter, nextStatementDate } from "@/lib/credit-cards";
import { formatInr, formatShortDate, localDateIso } from "@/lib/format";

export const CARD_BILL_SOURCE = "card-bill";

export type PlannedNotification = {
  key: string;
  group: string;
  title: string;
  body: string;
  at: number;
  path: string;
};

export type ReminderPlan = { planned: PlannedNotification[]; activeGroups: Set<string> };

type PlanOptions = { settings: CardReminderSettings; showAmounts: boolean; now?: Date };

type Due = { dueDate: string; amount?: number };

function dueDatesOf(card: CreditCard, today: string): Due[] {
  const open: Due[] = getCardBills(card, today).flatMap((bill) =>
    isOpenBill(bill) && bill.dueDate ? [{ dueDate: bill.dueDate, amount: bill.amount }] : []
  );
  if (card.statementDay && card.dueDay && isActiveCard(card)) {
    const dueDate = dueDateAfter(nextStatementDate(card.statementDay, today), card.dueDay);
    if (!open.some((due) => due.dueDate === dueDate)) open.push({ dueDate });
  }
  return open;
}

function reminderTime(dueDate: string, daysBefore: number, hour: number) {
  const [year, month, day] = dueDate.split("-").map(Number);
  return new Date(year, month - 1, day - daysBefore, hour).getTime();
}

function whenText(daysBefore: number) {
  if (daysBefore === 0) return "today";
  return daysBefore === 1 ? "tomorrow" : `in ${daysBefore} days`;
}

function textFor(card: CreditCard, { dueDate, amount }: Due, daysBefore: number, showAmounts: boolean) {
  const when = whenText(daysBefore);
  const date = formatShortDate(dueDate);
  const shown = amount !== undefined && showAmounts ? formatInr(amount) : undefined;
  if (card.autopay) {
    return {
      title: `${card.nickname} autopay ${when}`,
      body: shown ? `Keep ${shown} in your account for ${date}.` : `Keep enough balance in your account for ${date}.`,
    };
  }
  const title = `${card.nickname} bill due ${when}`;
  if (amount === undefined) return { title, body: `Check your bill and pay by ${date}.` };
  return { title, body: shown ? `${shown} to pay by ${date}.` : `Payment is due on ${date}.` };
}

function offsetsFor(card: CreditCard, days: number[]) {
  if (!card.autopay || days.length === 0) return days;
  const before = days.filter((day) => day > 0);
  return [before.length > 0 ? Math.min(...before) : 0];
}

export function planCardReminders(cards: CreditCard[], { settings, showAmounts, now = new Date() }: PlanOptions): ReminderPlan {
  const planned: PlannedNotification[] = [];
  const activeGroups = new Set<string>();
  if (!settings.enabled) return { planned, activeGroups };
  const today = localDateIso(now);

  for (const card of cards) {
    for (const due of dueDatesOf(card, today)) {
      const group = `${card.id}:${due.dueDate}`;
      activeGroups.add(group);
      for (const daysBefore of offsetsFor(card, settings.days)) {
        const at = reminderTime(due.dueDate, daysBefore, settings.hour);
        if (at <= now.getTime()) continue;
        planned.push({
          key: `${CARD_BILL_SOURCE}:${group}:${daysBefore}`,
          group,
          ...textFor(card, due, daysBefore, showAmounts),
          at,
          path: `/credit-cards?id=${encodeURIComponent(card.id)}`,
        });
      }
    }
  }
  return { planned, activeGroups };
}
