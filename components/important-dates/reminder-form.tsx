"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Cake, CalendarDays } from "lucide-react";
import { toast } from "sonner";
import type { Reminder } from "@/lib/types";
import { localDateIso, newId, nowIso, plural, todayIso } from "@/lib/format";
import { applyReminderDraft, MAX_REMINDER_LINKS, validateReminder, type ReminderDraft, type ReminderErrors } from "@/lib/important-dates";
import { isYearlessDate } from "@/lib/validation/date";
import { TEXT_LIMITS } from "@/lib/validation/text";
import { normalizeUrl, validateUrl } from "@/lib/validation/url";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { DatePicker } from "@/components/common/date-picker";
import { FormField, inputClass } from "@/components/common/form-field";
import { DISCARD_DESCRIPTION, useUnsavedChanges } from "@/components/common/form-overlay";
import { TimePicker } from "@/components/common/time-picker";
import { useAttachmentActions } from "@/components/files/use-attachment-actions";
import { ReminderAttachmentsField } from "@/components/important-dates/reminder-attachments-field";

export const REMINDER_FORM_ID = "reminder-form";

const quickDates = [
  { label: "Today", days: 0 },
  { label: "Tomorrow", days: 1 },
  { label: "Next week", days: 7 },
];

const kindClass = "h-11 w-full data-[state=on]:bg-foreground data-[state=on]:text-background md:h-9";

function dateIn(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return localDateIso(date);
}

type ReminderFormProps = { reminder?: Reminder; onSubmit: (reminder: Reminder) => void };

export function ReminderForm({ reminder, onSubmit }: ReminderFormProps) {
  const [draft, setDraft] = useState<ReminderDraft>({
    title: reminder?.title ?? "",
    isBirthday: Boolean(reminder?.birthday),
    date: reminder?.birthday ?? reminder?.date ?? "",
    time: reminder?.time ?? "",
    note: reminder?.note ?? "",
    files: reminder?.files ?? [],
    urls: reminder?.urls ?? [],
    notify: reminder?.notify ?? true,
  });
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [errors, setErrors] = useState<ReminderErrors>({});
  const formRef = useRef<HTMLFormElement>(null);
  const submitted = useRef(false);
  const [originalIds] = useState(() => new Set((reminder?.files ?? []).map((file) => file.id)));
  const { remove } = useAttachmentActions();
  const removeRef = useRef(remove);
  const filesRef = useRef(draft.files);
  const unsaved = draft.files.some((file) => !originalIds.has(file.id));

  useUnsavedChanges(
    { draft, link, uploading },
    unsaved || uploading ? `${DISCARD_DESCRIPTION} Files you uploaded here will be deleted from your vault.` : DISCARD_DESCRIPTION
  );

  useEffect(() => {
    removeRef.current = remove;
    filesRef.current = draft.files;
  });

  useEffect(
    () => () => {
      if (submitted.current) return;
      const orphans = filesRef.current.filter((file) => !originalIds.has(file.id));
      for (const file of orphans) void removeRef.current(file).catch(() => undefined);
      if (orphans.length) toast(`Discarded ${plural(orphans.length, "unsaved file")}`);
    },
    [originalIds]
  );

  function update(patch: Partial<ReminderDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors((current) => ({ ...current, ...Object.fromEntries(Object.keys(patch).map((key) => [key, null])) }));
  }

  function changeKind(kind: string) {
    if (!kind) return;
    const isBirthday = kind === "birthday";
    update({ isBirthday, ...(!isBirthday && isYearlessDate(draft.date) ? { date: "" } : {}) });
    setErrors((current) => ({ ...current, date: null }));
  }

  const onBusyChange = useCallback((busy: boolean) => {
    setUploading(busy);
    if (!busy) setFileError(null);
  }, []);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = validateReminder(draft);
    const pendingUrl = link.trim() ? normalizeUrl(link) : null;
    const nextLinkError = link.trim() ? validateUrl(link) : null;
    setErrors(next);
    setLinkError(nextLinkError);
    setFileError(uploading ? "Wait for uploads to finish, or cancel them" : null);
    if (Object.values(next).some(Boolean) || nextLinkError || uploading) {
      window.setTimeout(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    submitted.current = true;
    const urls = pendingUrl && !draft.urls.includes(pendingUrl) ? [...draft.urls, pendingUrl].slice(0, MAX_REMINDER_LINKS) : draft.urls;
    onSubmit(applyReminderDraft(reminder, { ...draft, urls }, { id: newId("rem"), now: nowIso() }));
  }

  return (
    <form ref={formRef} id={REMINDER_FORM_ID} onSubmit={submit} noValidate className="space-y-4">
      <ToggleGroup
        type="single"
        variant="outline"
        spacing={0}
        aria-label="Type"
        value={draft.isBirthday ? "birthday" : "date"}
        onValueChange={changeKind}
        className="grid w-full grid-cols-2"
      >
        <ToggleGroupItem value="date" className={kindClass}>
          <CalendarDays aria-hidden />
          Date
        </ToggleGroupItem>
        <ToggleGroupItem value="birthday" className={kindClass}>
          <Cake aria-hidden />
          Birthday
        </ToggleGroupItem>
      </ToggleGroup>

      <FormField id="reminder-title" label="Title" required error={errors.title}>
        {(control) => (
          <Input
            {...control}
            autoFocus={!reminder}
            value={draft.title}
            onChange={(event) => update({ title: event.target.value })}
            placeholder={draft.isBirthday ? "e.g. Asha's birthday" : "e.g. Renew car insurance"}
            autoComplete="off"
            maxLength={TEXT_LIMITS.title + 10}
            className={inputClass}
          />
        )}
      </FormField>

      <div className="space-y-2">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField
            id="reminder-date"
            label={draft.isBirthday ? "Birthday" : "Date"}
            required
            error={errors.date}
            hint={draft.isBirthday ? "Repeats every year. The year is optional" : undefined}
          >
            {(control) => (
              <DatePicker
                {...control}
                key={String(draft.isBirthday)}
                max={draft.isBirthday ? todayIso() : undefined}
                optionalYear={draft.isBirthday}
                value={draft.date}
                onValueChange={(date) => update({ date })}
              />
            )}
          </FormField>
          <FormField id="reminder-time" label="Time" optional error={errors.time}>
            {(control) => <TimePicker {...control} value={draft.time} onValueChange={(time) => update({ time })} />}
          </FormField>
        </div>
        {!draft.isBirthday && (
          <div className="flex flex-wrap gap-2">
            {quickDates.map(({ label, days }) => {
              const date = dateIn(days);
              const active = draft.date === date;
              return (
                <Button
                  key={label}
                  type="button"
                  variant={active ? "secondary" : "outline"}
                  aria-pressed={active}
                  className="h-11 px-3 md:h-8"
                  onClick={() => update({ date })}
                >
                  {label}
                </Button>
              );
            })}
          </div>
        )}
      </div>

      <FormField id="reminder-note" label="Note" optional error={errors.note}>
        {(control) => <Textarea {...control} value={draft.note} onChange={(event) => update({ note: event.target.value })} className="max-h-48" />}
      </FormField>

      <ReminderAttachmentsField
        files={draft.files}
        urls={draft.urls}
        link={link}
        linkError={linkError}
        onFilesChange={(files) => update({ files })}
        onUrlsChange={(urls) => update({ urls })}
        onLinkChange={setLink}
        onLinkError={setLinkError}
        onBusyChange={onBusyChange}
      />
      {fileError && (
        <p role="alert" className="text-xs text-destructive">
          {fileError}
        </p>
      )}

      <div className="flex min-h-11 items-center justify-between gap-4 rounded-lg border px-3 py-2.5">
        <div>
          <Label htmlFor="reminder-notify" className="text-sm font-medium">
            Notify me
          </Label>
          <p id="reminder-notify-hint" className="text-xs text-muted-foreground">
            {draft.time ? "At the time above" : "At 9:00 am on the day"}
          </p>
        </div>
        <Switch
          id="reminder-notify"
          aria-describedby="reminder-notify-hint"
          checked={draft.notify}
          onCheckedChange={(notify) => update({ notify })}
        />
      </div>
    </form>
  );
}
