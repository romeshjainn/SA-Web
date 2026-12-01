import type { Reminder } from "@/lib/types";
import { daysUntil, formatDate, formatTime, localDateIso, plural } from "@/lib/format";
import { isIsoDate, isYearlessDate, validateBirthday, validateDate } from "@/lib/validation/date";
import { validateNotes, validateTitle } from "@/lib/validation/text";
import { domainOf } from "@/lib/notes";
import type { ReminderPlan } from "@/lib/reminders/plan";

export const IMPORTANT_DATES_HREF = "/notes/dates";
export const DEFAULT_REMINDER_TIME = "09:00";
export const REMINDER_SOURCE = "important-date";
export const MAX_REMINDER_LINKS = 10;
export const MAX_SCHEDULED_REMINDERS = 200;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export type ReminderStatus = "overdue" | "today" | "upcoming" | "completed";

export const reminderStatuses: Record<ReminderStatus, string> = {
  overdue: "Overdue",
  today: "Today",
  upcoming: "Upcoming",
  completed: "Completed",
};

export const reminderStatusIds = Object.keys(reminderStatuses) as ReminderStatus[];

export const reminderToneClass: Record<ReminderStatus, string> = {
  overdue: "text-destructive",
  today: "text-warning",
  upcoming: "text-muted-foreground",
  completed: "text-muted-foreground",
};

export type ReminderGroups =Record<ReminderStatus, Reminder[]>;

export function reminderHref(id: string) {
  return `${IMPORTANT_DATES_HREF}?id=${encodeURIComponent(id)}`;
}

function birthdayInYear(birthday: string, year: number) {
  const date = `${year}${birthday.slice(-6)}`;
  return isIsoDate(date) ? date : `${year}-02-28`;
}

export function nextBirthday(birthday: string, from: string) {
  const year = Number(from.slice(0, 4));
  const date = birthdayInYear(birthday, year);
  return date >= from ? date : birthdayInYear(birthday, year + 1);
}

export function reminderDate({ date, birthday }: Pick<Reminder, "date" | "birthday">, now: Date) {
  if (!birthday) return date;
  const next = nextBirthday(birthday, localDateIso(now));
  return date > next ? date : next;
}

export function birthdayAge(birthday: string, on: string) {
  const age = Number(on.slice(0, 4)) - Number(birthday.slice(0, 4));
  return isIsoDate(birthday) && age > 0 ? age : undefined;
}

export function reminderDueAt({ date, time }: Pick<Reminder, "date" | "time">) {
  return new Date(`${date}T${time ?? DEFAULT_REMINDER_TIME}:00`);
}

export function reminderStatus(reminder: Reminder, now: Date): ReminderStatus {
  if (reminder.completedAt) return "completed";
  const today = localDateIso(now);
  const date = reminderDate(reminder, now);
  if (date < today) return "overdue";
  if (date > today) return "upcoming";
  return !reminder.birthday && reminder.time && reminderDueAt(reminder).getTime() <= now.getTime() ? "overdue" : "today";
}

function compareDue(a: Reminder, b: Reminder, now: Date) {
  return `${reminderDate(a, now)} ${a.time ?? ""}`.localeCompare(`${reminderDate(b, now)} ${b.time ?? ""}`) || a.title.localeCompare(b.title);
}

export function groupReminders(reminders: Reminder[], now: Date): ReminderGroups {
  const groups: ReminderGroups = { overdue: [], today: [], upcoming: [], completed: [] };
  for (const reminder of reminders) groups[reminderStatus(reminder, now)].push(reminder);
  for (const status of ["overdue", "today", "upcoming"] as const) groups[status].sort((a, b) => compareDue(a, b, now));
  groups.completed.sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  return groups;
}

export function dueReminders(reminders: Reminder[], now: Date) {
  const { overdue, today } = groupReminders(reminders, now);
  return [...overdue, ...today];
}

export function matchesReminder(reminder: Reminder, query: string) {
  const term = query.trim().toLowerCase();
  if (!term) return true;
  return [reminder.title, reminder.note, formatDate(reminder.birthday ?? reminder.date), reminder.birthday && "birthday", ...reminder.urls.map(domainOf), ...reminder.files.map((file) => file.name)].some((text) =>
    text?.toLowerCase().includes(term)
  );
}

export function reminderWhen({ date, birthday, time }: Pick<Reminder, "date" | "birthday" | "time">) {
  const day = formatDate(birthday ?? date);
  return time ? `${day}, ${formatTime(time)}` : day;
}

export function reminderDistance(reminder: Pick<Reminder, "date" | "birthday">, now: Date) {
  const days = daysUntil(reminderDate(reminder, now), localDateIso(now));
  if (days === 0) return "Today";
  if (days === 1) return "Tomorrow";
  if (days === -1) return "Yesterday";
  return days > 0 ? `In ${plural(days, "day")}` : `${plural(-days, "day")} ago`;
}

export function attachmentCount(reminder: Reminder) {
  return reminder.files.length + reminder.urls.length;
}

export function withCompleted(reminder: Reminder, completedAt: string | null, updatedAt: string): Reminder {
  const next: Reminder = { ...reminder, updatedAt };
  if (reminder.birthday) {
    const today = completedAt && localDateIso(new Date(completedAt));
    if (today && reminderDate(reminder, new Date(completedAt)) === today) next.date = birthdayInYear(reminder.birthday, Number(today.slice(0, 4)) + 1);
    delete next.completedAt;
  } else if (completedAt) next.completedAt = completedAt;
  else delete next.completedAt;
  return next;
}

function plannedDates(reminder: Reminder, now: Date) {
  const date = reminderDate(reminder, now);
  if (!reminder.birthday || reminderDueAt({ date, time: reminder.time }).getTime() > now.getTime()) return [date];
  return [date, birthdayInYear(reminder.birthday, Number(date.slice(0, 4)) + 1)];
}

function notificationBody(reminder: Reminder, date: string) {
  if (!reminder.birthday) return `Due ${reminderWhen(reminder)}`;
  const age = birthdayAge(reminder.birthday, date);
  return age ? `Birthday today, turning ${age}` : "Birthday today";
}

export function planReminderNotifications(reminders: Reminder[], now: Date): ReminderPlan {
  const plan: ReminderPlan = { planned: [], activeGroups: new Set() };
  for (const reminder of reminders) {
    if (reminder.completedAt || !reminder.notify) continue;
    for (const date of plannedDates(reminder, now)) {
      const at = reminderDueAt({ date, time: reminder.time }).getTime();
      const group = `${reminder.id}:${at}`;
      plan.activeGroups.add(group);
      if (at <= now.getTime()) continue;
      plan.planned.push({
        key: `${REMINDER_SOURCE}:${group}`,
        group,
        title: reminder.title,
        body: notificationBody(reminder, date),
        at,
        path: reminderHref(reminder.id),
      });
    }
  }
  plan.planned.sort((a, b) => a.at - b.at);
  plan.planned.splice(MAX_SCHEDULED_REMINDERS);
  return plan;
}

export type ReminderDraft = Pick<Reminder, "title" | "date" | "files" | "urls" | "notify"> & { isBirthday?: boolean; time: string; note: string };

export type ReminderErrors = Partial<Record<"title" | "date" | "time" | "note", string | null>>;

export function validateReminder(draft: ReminderDraft): ReminderErrors {
  return {
    title: validateTitle(draft.title),
    date: draft.isBirthday
      ? validateBirthday(draft.date, { required: true })
      : isYearlessDate(draft.date)
        ? "Enter the year too"
        : validateDate(draft.date, { required: true }),
    time: draft.time && !TIME.test(draft.time) ? "Enter a valid time" : null,
    note: validateNotes(draft.note),
  };
}

export function applyReminderDraft(base: Reminder | undefined, draft: ReminderDraft, { id, now }: { id: string; now: string }): Reminder {
  const date = draft.date.trim();
  return {
    id: base?.id ?? id,
    title: draft.title.trim(),
    ...(draft.isBirthday
      ? { date: base && base.birthday === date ? base.date : nextBirthday(date, localDateIso(new Date(now))), birthday: date }
      : { date }),
    ...(draft.time ? { time: draft.time } : {}),
    ...(draft.note.trim() ? { note: draft.note.trim() } : {}),
    files: draft.files,
    urls: draft.urls,
    notify: draft.notify,
    ...(base?.completedAt && !draft.isBirthday ? { completedAt: base.completedAt } : {}),
    createdAt: base?.createdAt ?? now,
    updatedAt: now,
  };
}
