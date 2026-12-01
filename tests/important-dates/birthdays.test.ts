import { describe, expect, it } from "vitest";
import type { Reminder } from "@/lib/types";
import {
  applyReminderDraft,
  birthdayAge,
  groupReminders,
  matchesReminder,
  nextBirthday,
  planReminderNotifications,
  reminderDate,
  reminderDistance,
  reminderStatus,
  reminderWhen,
  validateReminder,
  withCompleted,
} from "@/lib/important-dates";
import { formatDateText, parseDateText } from "@/lib/validation/date";

const now = new Date(2026, 11, 1, 12, 0);

function birthday(value: string, patch: Partial<Reminder> = {}): Reminder {
  return { id: value, title: value, date: nextBirthday(value, "2026-12-01"), birthday: value, files: [], urls: [], notify: true, createdAt: "c", updatedAt: "u", ...patch };
}

describe("occurrences", () => {
  it("finds the next one, with or without a year", () => {
    expect(nextBirthday("1990-12-01", "2026-12-01")).toBe("2026-12-01");
    expect(nextBirthday("1990-11-30", "2026-12-01")).toBe("2027-11-30");
    expect(nextBirthday("--12-05", "2026-12-01")).toBe("2026-12-05");
  });

  it("puts 29 Feb on 28 Feb outside leap years", () => {
    expect(nextBirthday("2000-02-29", "2027-01-01")).toBe("2027-02-28");
    expect(nextBirthday("--02-29", "2028-01-01")).toBe("2028-02-29");
    expect(nextBirthday("--02-29", "2027-03-01")).toBe("2028-02-29");
  });

  it("rolls over on its own and is never overdue", () => {
    const item = birthday("--12-05");
    expect(reminderStatus(item, new Date(2026, 11, 5, 23, 0))).toBe("today");
    expect(reminderStatus({ ...item, time: "08:00" }, new Date(2026, 11, 5, 23, 0))).toBe("today");
    expect(reminderStatus(item, new Date(2026, 11, 6))).toBe("upcoming");
    expect(reminderDate(item, new Date(2026, 11, 6))).toBe("2027-12-05");
    expect(reminderDistance(item, now)).toBe("In 4 days");
  });

  it("sorts with other dates by the next occurrence", () => {
    const groups = groupReminders([birthday("1990-01-02"), { ...birthday("--12-05"), id: "plain", birthday: undefined, date: "2026-12-20" }, birthday("--12-05")], now);
    expect(groups.upcoming.map((item) => item.id)).toEqual(["--12-05", "plain", "1990-01-02"]);
  });

  it("shows the birth date and the age", () => {
    expect(reminderWhen(birthday("1990-12-05"))).toBe("05-12-1990");
    expect(reminderWhen(birthday("--12-05", { time: "09:30" }))).toBe("05-12, 9:30 am");
    expect(birthdayAge("1990-12-05", "2026-12-05")).toBe(36);
    expect(birthdayAge("--12-05", "2026-12-05")).toBeUndefined();
    expect(birthdayAge("2026-12-01", "2026-12-01")).toBeUndefined();
    expect(matchesReminder(birthday("--12-05"), "birthday")).toBe(true);
  });
});

describe("marking done", () => {
  const onDay = new Date(2026, 11, 5, 12, 0);
  const item = birthday("--12-05");

  it("moves to next year on the day and stays open", () => {
    const done = withCompleted(item, onDay.toISOString(), "n");
    expect(done).toMatchObject({ date: "2027-12-05", birthday: "--12-05", updatedAt: "n" });
    expect(done).not.toHaveProperty("completedAt");
    expect(reminderStatus(done, onDay)).toBe("upcoming");
    expect(withCompleted(done, onDay.toISOString(), "n").date).toBe("2027-12-05");
    expect(withCompleted(item, null, "n").date).toBe("2026-12-05");
  });

  it("changes nothing on other days", () => {
    expect(withCompleted(item, now.toISOString(), "n").date).toBe("2026-12-05");
  });
});

describe("drafts", () => {
  const draft = { isBirthday: true, title: "Asha", date: "--02-29", time: "", note: "", files: [], urls: [], notify: true };

  it("accepts a birthday without a year and requires one elsewhere", () => {
    expect(validateReminder(draft).date).toBeNull();
    expect(validateReminder({ ...draft, date: "1990-03-05" }).date).toBeNull();
    for (const date of ["", "--02-30", "05-1", "2999-01-01"]) expect(validateReminder({ ...draft, date }).date).toBeTruthy();
    expect(validateReminder({ ...draft, isBirthday: false }).date).toBe("Enter the year too");
  });

  it("stores the birth date with its next occurrence and keeps a finished year", () => {
    const at = now.toISOString();
    const created = applyReminderDraft(undefined, draft, { id: "x", now: at });
    expect(created).toMatchObject({ birthday: "--02-29", date: "2027-02-28" });
    expect(created).not.toHaveProperty("isBirthday");
    const done = { ...created, date: "2028-02-29" };
    expect(applyReminderDraft(done, draft, { id: "x", now: at }).date).toBe("2028-02-29");
    expect(applyReminderDraft(done, { ...draft, date: "--12-09" }, { id: "x", now: at }).date).toBe("2026-12-09");
    expect(applyReminderDraft({ ...created, completedAt: "c" }, draft, { id: "x", now: at })).not.toHaveProperty("completedAt");
    expect(applyReminderDraft(created, { ...draft, isBirthday: false, date: "2026-12-09" }, { id: "x", now: at })).not.toHaveProperty("birthday");
  });
});

describe("notifications", () => {
  it("plans the next occurrence, then next year's once the time has passed", () => {
    expect(planReminderNotifications([birthday("1990-12-05")], now).planned).toMatchObject([
      { at: new Date(2026, 11, 5, 9).getTime(), body: "Birthday today, turning 36" },
    ]);
    const after = planReminderNotifications([birthday("--12-01")], now);
    expect(after.planned).toMatchObject([{ at: new Date(2027, 11, 1, 9).getTime(), body: "Birthday today" }]);
    expect(after.activeGroups.size).toBe(2);
  });
});

describe("typed dates", () => {
  it("adds separators and pads typed separators", () => {
    expect(["0", "05", "053", "05031990", "05/03/1990", "5-", "05-3-", "1990-03-05"].map(formatDateText)).toEqual([
      "0",
      "05",
      "05-3",
      "05-03-1990",
      "05-03-1990",
      "05",
      "05-03",
      "05-03-1990",
    ]);
  });

  it("parses complete dates only", () => {
    expect(parseDateText("05-03-1990")).toBe("1990-03-05");
    expect(parseDateText("5/3/1990")).toBe("1990-03-05");
    for (const text of ["", "05-03", "05-03-19", "31-02-2026"]) expect(parseDateText(text)).toBeNull();
    expect(parseDateText("29-02", { optionalYear: true })).toBe("--02-29");
    expect(parseDateText("30-02", { optionalYear: true })).toBeNull();
  });
});
