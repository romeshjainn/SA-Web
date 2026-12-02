"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, Plus, Search, SearchX, X } from "lucide-react";
import { toast } from "sonner";
import type { Reminder } from "@/lib/types";
import {
  groupReminders,
  IMPORTANT_DATES_HREF,
  inReminderFilter,
  matchesReminder,
  reminderDate,
  reminderFilters,
  reminderStatusIds,
  withCompleted,
  type ReminderFilter,
} from "@/lib/important-dates";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import { formatDate, nowIso, plural } from "@/lib/format";
import { refreshReminderPermission, requestReminderPermission } from "@/lib/reminders/native";
import { useTrackAccess, useVault } from "@/lib/vault-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { FormOverlay } from "@/components/common/form-overlay";
import { storedFileRef } from "@/components/files/attachment-ref";
import { NotesTabs } from "@/components/notes/notes-tabs";
import { NotificationNotice } from "@/components/important-dates/notification-notice";
import { ReminderDetail } from "@/components/important-dates/reminder-detail";
import { REMINDER_FORM_ID, ReminderForm } from "@/components/important-dates/reminder-form";
import { ReminderSection } from "@/components/important-dates/reminder-section";
import { useNow } from "@/components/important-dates/use-now";

type ImportantDatesViewProps = { initialId?: string; startAdding?: boolean; startAsBill?: boolean };

async function askForPermission() {
  if ((await refreshReminderPermission()) === "prompt") await requestReminderPermission();
}

export function ImportantDatesView({ initialId, startAdding, startAsBill = false }: ImportantDatesViewProps) {
  const { reminders, actions } = useVault();
  const router = useRouter();
  const now = useNow();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<ReminderFilter>("all");
  const [selected, setSelected] = useState({ id: initialId ?? null, open: Boolean(initialId) });
  const [form, setForm] = useState<{ open: boolean; key: number; editingId?: string; bill?: boolean }>({ open: Boolean(startAdding), key: 0, bill: startAsBill });
  const [deleting, setDeleting] = useState<{ open: boolean; reminder: Reminder | null }>({ open: false, reminder: null });
  const [link, setLink] = useState({ initialId, startAdding });

  if (link.initialId !== initialId || link.startAdding !== startAdding) {
    setLink({ initialId, startAdding });
    if (initialId && initialId !== link.initialId) setSelected({ id: initialId, open: true });
    if (startAdding && !link.startAdding) setForm((current) => ({ open: true, key: current.key + 1, bill: startAsBill }));
  }

  const checked = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!initialId || checked.current === initialId) return;
    checked.current = initialId;
    if (!reminders.some((reminder) => reminder.id === initialId)) toast.error("That reminder isn't in your vault anymore");
  }, [initialId, reminders]);

  const detail = reminders.find((reminder) => reminder.id === selected.id) ?? null;
  const editing = form.editingId ? reminders.find((reminder) => reminder.id === form.editingId) : undefined;
  const detailOpen = selected.open && detail !== null;

  const linkConsumed = Boolean(initialId || startAdding) && !detailOpen && !form.open;
  useEffect(() => {
    if (!linkConsumed) return;
    checked.current = undefined;
    router.replace(IMPORTANT_DATES_HREF, { scroll: false });
  }, [linkConsumed, router]);

  useTrackAccess("reminders", selected.id, detailOpen);

  const groups = useMemo(() => groupReminders(reminders.filter((reminder) => matchesReminder(reminder, query) && inReminderFilter(reminder, filter, now)), now), [reminders, query, filter, now]);
  const totals = useMemo(() => groupReminders(reminders, now), [reminders, now]);
  const trimmed = query.trim();
  const isEmpty = reminders.length === 0;
  const noResults = !isEmpty && reminderStatusIds.every((status) => groups[status].length === 0);
  const allDone = !isEmpty && !trimmed && filter === "all" && totals.completed.length === reminders.length;
  const summary = [
    totals.overdue.length > 0 && `${totals.overdue.length} overdue`,
    totals.today.length > 0 && `${totals.today.length} today`,
    `${totals.upcoming.length} upcoming`,
  ]
    .filter(Boolean)
    .join(" · ");

  function openForm(editingId?: string) {
    setSelected((current) => ({ ...current, open: false }));
    setForm((current) => ({ open: true, key: current.key + 1, editingId }));
  }

  function save(reminder: Reminder) {
    const current = reminders.find((item) => item.id === reminder.id);
    const next = current ? withCompleted(reminder, current.completedAt ?? null, reminder.updatedAt) : reminder;
    actions.save("reminders", next);
    const removed = (current?.files ?? []).filter((file) => storedFileRef(file) && !next.files.some((kept) => kept.id === file.id));
    if (removed.length) {
      void actions
        .discardAttachments(removed.map((file) => file.id))
        .then((failed) => {
          if (failed > 0)
            toast.warning(`Couldn't delete ${plural(failed, "removed file")} yet`, { description: "Vault will try again the next time it syncs." });
        })
        .catch(() => undefined);
    }
    setForm((state) => ({ ...state, open: false }));
    haptic("success");
    toast.success(`${next.bill ? "Bill" : "Date"} ${current ? "saved" : "added"}`);
    if (next.notify && !next.completedAt) void askForPermission().catch(() => undefined);
  }

  function toggle(reminder: Reminder) {
    const completing = !reminder.completedAt;
    const at = nowIso();
    const next = withCompleted(reminder, completing ? at : null, at);
    actions.save("reminders", next);
    haptic("success");
    const moved = completing && reminder.repeat ? { description: `Next one is due ${formatDate(reminderDate(next, new Date(at)))}.` } : {};
    if (completing) setSelected((current) => ({ ...current, open: false }));
    toast.success(completing ? `“${reminder.title}” ${reminder.bill ? "paid" : "done"}` : `“${reminder.title}” is active again`, {
      ...moved,
      action: { label: "Undo", onClick: () => actions.save("reminders", withCompleted(reminder, reminder.completedAt ?? null, nowIso())) },
    });
  }

  function changeNotify(reminder: Reminder, notify: boolean) {
    actions.save("reminders", { ...reminder, notify, updatedAt: nowIso() });
    if (notify) void askForPermission().catch(() => undefined);
  }

  function requestDelete(reminder: Reminder) {
    setSelected((current) => ({ ...current, open: false }));
    setDeleting({ open: true, reminder });
  }

  function confirmDelete() {
    const { reminder } = deleting;
    setDeleting((current) => ({ ...current, open: false }));
    if (!reminder) return;
    const undo = actions.remove("reminders", reminder.id);
    toast.success(`“${reminder.title}” deleted`, { action: { label: "Undo", onClick: undo } });
  }

  return (
    <div className="space-y-6 md:space-y-8">
      <div className="space-y-4">
        <NotesTabs />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight md:text-xl">Bills & dates</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">{isEmpty ? "Nothing saved yet" : summary}</p>
          </div>
          {!isEmpty && (
            <Button className="max-md:hidden h-11 px-3 md:h-9" onClick={() => openForm()}>
              <Plus aria-hidden />
              Add bill or date
            </Button>
          )}
        </div>
        <NotificationNotice />
        {!isEmpty && (
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search bills and dates"
              aria-label="Search bills and dates"
              autoComplete="off"
              enterKeyHint="search"
              className="h-11 bg-card pr-11 pl-9 text-base md:h-9 md:text-sm [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-0 size-11 -translate-y-1/2 text-muted-foreground md:right-1 md:size-7"
              >
                <X aria-hidden />
              </Button>
            )}
          </div>
        )}
        {!isEmpty && (
          <div role="group" aria-label="Filter" className="flex gap-2 overflow-x-auto pb-1">
            {(Object.keys(reminderFilters) as ReminderFilter[]).map((id) => (
              <Button
                key={id}
                variant="outline"
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
                className={cn("h-11 shrink-0 rounded-full px-4 md:h-8", filter === id && "border-primary bg-primary text-primary-foreground hover:text-primary-foreground")}
              >
                {reminderFilters[id]}
              </Button>
            ))}
          </div>
        )}
      </div>

      {isEmpty ? (
        <EmptyState
          icon={CalendarClock}
          title="Never miss a bill or date"
          description="Save a bill, renewal or birthday. Vault can remind you before it's due."
        >
          <Button className="h-11 px-4 md:h-9" onClick={() => openForm()}>
            <Plus aria-hidden />
            Add bill or date
          </Button>
        </EmptyState>
      ) : noResults ? (
        <EmptyState icon={SearchX} title={trimmed ? `Nothing matches “${trimmed}”` : `Nothing under “${reminderFilters[filter]}”`}
          description={trimmed ? "Try another name or a word from the note." : "Choose All to see everything."}
       >
          <Button variant="outline" className="h-11 px-4 md:h-9" onClick={() => { setQuery(""); setFilter("all"); }}>
            Show all
          </Button>
        </EmptyState>
      ) : (
        <>
          {allDone && <p className="rounded-xl border bg-card px-4 py-5 text-sm text-muted-foreground shadow-card">All caught up. New bills and dates will show here.</p>}
          {reminderStatusIds.map((status) => (
            <ReminderSection
              key={status}
              status={status}
              reminders={groups[status]}
              now={now}
              forceOpen={Boolean(trimmed)}
              onOpen={(reminder) => setSelected({ id: reminder.id, open: true })}
              onToggle={toggle}
              onEdit={(reminder) => openForm(reminder.id)}
              onDelete={requestDelete}
            />
          ))}
        </>
      )}

      <ReminderDetail
        reminder={detail}
        now={now}
        open={detailOpen}
        onOpenChange={(open) => setSelected((current) => ({ ...current, open }))}
        onToggle={toggle}
        onNotifyChange={changeNotify}
        onEdit={(reminder) => openForm(reminder.id)}
        onDelete={requestDelete}
      />
      <FormOverlay
        key={form.key}
        open={form.open}
        onOpenChange={(open) => setForm((current) => ({ ...current, open }))}
        title={form.editingId ? (editing?.bill ? "Edit bill" : "Edit date") : "Add bill or date"}
        formId={REMINDER_FORM_ID}
        submitLabel="Save"
      >
        <ReminderForm reminder={editing} startAsBill={form.bill} onSubmit={save} />
      </FormOverlay>
      <ConfirmDeleteDialog
        open={deleting.open}
        onOpenChange={(open) => setDeleting((current) => ({ ...current, open }))}
        title={`Delete “${deleting.reminder?.title ?? ""}”?`}
        description="This reminder, its notification and its attachments will be removed from your vault. You can undo right after."
        onConfirm={confirmDelete}
      />
    </div>
  );
}
