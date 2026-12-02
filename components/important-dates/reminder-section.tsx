"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Reminder } from "@/lib/types";
import { reminderStatuses, reminderToneClass, type ReminderStatus } from "@/lib/important-dates";
import { ReminderRow } from "@/components/important-dates/reminder-row";

type ReminderSectionProps = {
  status: ReminderStatus;
  reminders: Reminder[];
  now: Date;
  forceOpen: boolean;
  onOpen: (reminder: Reminder) => void;
  onToggle: (reminder: Reminder) => void;
  onEdit: (reminder: Reminder) => void;
  onDelete: (reminder: Reminder) => void;
};

export function ReminderSection({ status, reminders, now, forceOpen, onOpen, onToggle, onEdit, onDelete }: ReminderSectionProps) {
  const [expanded, setExpanded] = useState(false);
  if (reminders.length === 0) return null;

  const collapsible = status === "completed" && !forceOpen;
  const open = !collapsible || expanded;
  const headingId = `reminders-${status}`;
  const heading = (
    <>
      <span className={cn(status !== "upcoming" && reminderToneClass[status])}>{reminderStatuses[status]}</span>
      <span className="font-mono text-xs font-normal text-muted-foreground tabular-nums">{reminders.length}</span>
    </>
  );

  return (
    <section aria-labelledby={headingId} className="space-y-2.5">
      <h3 id={headingId} className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 bg-background py-1.5 text-sm font-semibold md:top-16">
        {collapsible ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setExpanded((value) => !value)}
            className="flex min-h-11 items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9"
          >
            {heading}
            <ChevronDown
              className={cn("size-4 text-muted-foreground transition-transform duration-150 motion-reduce:transition-none", open && "rotate-180")}
              aria-hidden
            />
          </button>
        ) : (
          <span className="flex items-center gap-2">{heading}</span>
        )}
      </h3>
      {open && (
        <ul className={cn("list-in divide-y rounded-xl border bg-card shadow-card", status === "overdue" && "border-destructive/30")}>
          {reminders.map((reminder) => (
            <ReminderRow
              key={reminder.id}
              reminder={reminder}
              status={status}
              now={now}
              onOpen={() => onOpen(reminder)}
              onToggle={() => onToggle(reminder)}
              onEdit={() => onEdit(reminder)}
              onDelete={() => onDelete(reminder)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
