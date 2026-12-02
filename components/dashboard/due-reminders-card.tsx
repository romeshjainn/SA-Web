"use client";

import Link from "next/link";
import { CalendarClock, ReceiptText } from "lucide-react";
import { cn } from "@/lib/utils";
import { upcomingReminders, IMPORTANT_DATES_HREF, reminderDistance, reminderHref, reminderTone, reminderWhen } from "@/lib/important-dates";
import { useVault } from "@/lib/vault-store";
import { DashboardSection } from "@/components/dashboard/dashboard-section";
import { useNow } from "@/components/important-dates/use-now";

const LIMIT = 3;
export const DUE_WINDOW_DAYS = 7;

export function DueRemindersCard() {
  const { reminders } = useVault();
  const now = useNow();
  const due = upcomingReminders(reminders, now, DUE_WINDOW_DAYS);
  if (due.length === 0) return null;

  return (
    <DashboardSection id="home-dates" title="Bills & dates" description="Overdue or due in the next 7 days" className="scroll-mt-20">
      <ul className="list-in px-2 pb-2 md:px-3 md:pb-3">
        {due.slice(0, LIMIT).map((reminder) => (
          <li key={reminder.id}>
            <Link
              href={reminderHref(reminder.id)}
              className="flex min-h-14 items-center gap-3 rounded-lg px-2 py-2 outline-none transition-colors duration-150 hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-cat-bill/10 text-cat-bill">
                {reminder.bill ? <ReceiptText className="size-5" aria-hidden /> : <CalendarClock className="size-5" aria-hidden />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{reminder.title}</span>
                <span className="truncate font-mono text-xs text-muted-foreground tabular-nums">{reminderWhen(reminder)}</span>
              </span>
              <span className={cn("shrink-0 text-xs font-medium", reminderTone(reminder, now))}>{reminderDistance(reminder, now)}</span>
            </Link>
          </li>
        ))}
      </ul>
      {due.length > LIMIT && (
        <div className="border-t px-2 py-2 md:px-3">
          <Link
            href={IMPORTANT_DATES_HREF}
            className="flex h-11 items-center justify-center rounded-lg text-sm text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:h-9"
          >
            Show all {due.length}
          </Link>
        </div>
      )}
    </DashboardSection>
  );
}
