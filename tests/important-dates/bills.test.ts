import { describe, expect, it } from "vitest";
import type { Reminder } from "@/lib/types";
import {
  applyReminderDraft,
  inReminderFilter,
  missesNotification,
  nextRepeatDate,
  planReminderNotifications,
  reminderDraft,
  validateReminder,
  withCompleted,
} from "@/lib/important-dates";

const now = new Date(2026, 11, 2, 12);
const bill = (patch: Partial<Reminder> = {}): Reminder => ({
  id: "b1",
  title: "Electricity",
  date: "2026-12-10",
  files: [],
  urls: [],
  notify: true,
  bill: { amount: 1200 },
  repeat: { every: "monthly", day: 10 },
  createdAt: "2026-11-01",
  updatedAt: "2026-11-01",
  ...patch,
});

describe("repeating bills", () => {
  it("moves to the next date and returns to the 31st after a short month", () => {
    expect(nextRepeatDate("2027-01-31", { every: "monthly", day: 31 })).toBe("2027-02-28");
    expect(nextRepeatDate("2027-02-28", { every: "monthly", day: 31 })).toBe("2027-03-31");
    expect(nextRepeatDate("2028-02-29", { every: "yearly", day: 29 })).toBe("2029-02-28");
    expect(nextRepeatDate("2026-12-10", { every: "monthly", day: 10 })).toBe("2027-01-10");
  });

  it("stays active when paid, and undo restores the old date", () => {
    const paid = withCompleted(bill(), now.toISOString(), now.toISOString());
    expect(paid).toMatchObject({ date: "2027-01-10" });
    expect(paid.completedAt).toBeUndefined();
    expect(withCompleted(bill(), null, now.toISOString()).date).toBe("2026-12-10");
    const once = withCompleted(bill({ repeat: undefined }), now.toISOString(), now.toISOString());
    expect(once.completedAt).toBeDefined();
  });

  it("plans each early alert for this date and the next", () => {
    const { planned } = planReminderNotifications([bill({ alertDays: [3, 0] })], now);
    expect(planned.map((item) => new Date(item.at).getDate())).toEqual([7, 10, 7, 10]);
    expect(planned[0].body).toMatch(/^Due in 3 days/);
    expect(new Set(planned.map((item) => item.group)).size).toBe(4);
  });
});

describe("bill form", () => {
  it("round-trips a bill and keeps its repeat day", () => {
    const original = bill({ date: "2027-02-28", repeat: { every: "monthly", day: 31 } });
    const saved = applyReminderDraft(original, reminderDraft(original), { id: "x", now: now.toISOString() });
    expect(saved).toMatchObject({ bill: { amount: 1200 }, repeat: { every: "monthly", day: 31 } });
  });

  it("starts a new bill as monthly with early alerts", () => {
    expect(reminderDraft(undefined, true)).toMatchObject({ isBill: true, repeat: "monthly", alertDays: [3, 1, 0] });
    expect(reminderDraft(undefined)).toMatchObject({ isBill: false, repeat: "none", alertDays: [0] });
  });

  it("drops bill details when changed to a birthday and checks the amount", () => {
    const draft = { ...reminderDraft(bill()), isBill: false, isBirthday: true, repeat: "none" as const, date: "1990-05-01" };
    const saved = applyReminderDraft(bill(), draft, { id: "x", now: now.toISOString() });
    expect(saved.bill).toBeUndefined();
    expect(saved.repeat).toBeUndefined();
    expect(validateReminder({ ...reminderDraft(bill()), amount: "1.2.3" }).amount).toBeTruthy();
  });

  it("warns only when every alert has passed", () => {
    expect(missesNotification({ date: "2026-12-04", time: "", alertDays: [3] }, now)).toBe(true);
    expect(missesNotification({ date: "2026-12-04", time: "", alertDays: [3, 0] }, now)).toBe(false);
  });

  it("filters due soon and bills", () => {
    expect(inReminderFilter(bill(), "soon", now)).toBe(true);
    expect(inReminderFilter(bill({ date: "2027-03-01" }), "soon", now)).toBe(false);
    expect(inReminderFilter(bill({ bill: undefined }), "bills", now)).toBe(false);
  });
});
