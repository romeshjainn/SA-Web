"use client";

import Link from "next/link";
import { CalendarClock, ReceiptText } from "lucide-react";
import { cn } from "@/lib/utils";
import { upcomingReminders, IMPORTANT_DATES_HREF, reminderDistance, reminderHref, reminderTone, reminderWhen } from "@/lib/important-dates";
import { useVault } from "@/lib/vault-store";
import { DashboardSection, dashboardListClass, dashboardRowClass } from "@/components/dashboard/dashboard-section";
import { useNow } from "@/components/important-dates/use-now";

const LIMIT = 3;
export const DUE_WINDOW_DAYS = 7;

export function DueRemindersCard() {
  const { reminders } = useVault();
  const now = useNow();
  const due = upcomingReminders(reminders, now, DUE_WINDOW_DAYS);
  if (due.length === 0) return null;

  return (
    <DashboardSection
      id="home-dates"
      title="Bills & dates"
      description="Overdue or due in the next 7 days"
      className="scroll-mt-20"
      action={
        due.length > LIMIT && (
          <Link
            href={IMPORTANT_DATES_HREF}
            className="flex h-11 shrink-0 items-center rounded-lg px-2 text-sm text-muted-foreground outline-none transition-colors duration-150 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:h-9"
          >
            Show all {due.length}
          </Link>
        )
      }
    >
      <ul className={dashboardListClass}>
        {due.slice(0, LIMIT).map((reminder) => (
          <li key={reminder.id}>
            <Link href={reminderHref(reminder.id)} className={dashboardRowClass}>
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-cat-bill/10 text-cat-bill">
                {reminder.bill ? <ReceiptText className="size-4" aria-hidden /> : <CalendarClock className="size-4" aria-hidden />}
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
    </DashboardSection>
  );
}
