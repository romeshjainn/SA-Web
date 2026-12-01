import type { CardReminderSettings } from "@/lib/types";

export const REMINDER_DAYS = [7, 5, 3, 2, 1, 0];
export const REMINDER_HOURS = [7, 8, 9, 10, 12, 18, 20];
export const DEFAULT_CARD_REMINDERS: CardReminderSettings = { enabled: true, days: [5, 3, 1, 0], hour: 9 };

export function readCardReminders(value: Partial<CardReminderSettings> | undefined): CardReminderSettings {
  const { enabled, days, hour } = value ?? {};
  return {
    enabled: typeof enabled === "boolean" ? enabled : DEFAULT_CARD_REMINDERS.enabled,
    days: Array.isArray(days) ? REMINDER_DAYS.filter((day) => days.includes(day)) : DEFAULT_CARD_REMINDERS.days,
    hour: typeof hour === "number" && Number.isInteger(hour) && hour >= 0 && hour <= 23 ? hour : DEFAULT_CARD_REMINDERS.hour,
  };
}

export function reminderDayLabel(days: number) {
  if (days === 0) return "On the due date";
  return days === 1 ? "1 day before" : `${days} days before`;
}

export function reminderHourLabel(hour: number) {
  return `${hour % 12 || 12}:00 ${hour >= 12 ? "pm" : "am"}`;
}
