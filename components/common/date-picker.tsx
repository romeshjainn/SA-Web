"use client";

import { useId, useState } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/utils";
import { localDateIso, todayIso } from "@/lib/format";
import { dateText, formatDateText, isIsoDate, isYearlessDate, parseDateText } from "@/lib/validation/date";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { FormattedInput } from "@/components/common/formatted-input";
import { PickerOverlay } from "@/components/common/picker-overlay";

const YEARS_BACK = 130;
const YEARS_AHEAD = 75;
const LEAP_YEAR = 2000;

const isDigit = (char: string) => /\d/.test(char);

function toDate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

type DatePanelProps = {
  value: string;
  min?: string;
  max?: string;
  optionalYear: boolean;
  onPick: (value: string) => void;
  onValueChange: (value: string) => void;
};

function DatePanel({ value, min, max, optionalYear, onPick, onValueChange }: DatePanelProps) {
  const yearId = useId();
  const [includeYear, setIncludeYear] = useState(!optionalYear || !isYearlessDate(value));
  const today = todayIso();
  const year = Number(today.slice(0, 4));
  const monthAndDay = isYearlessDate(value) ? value.slice(2) : isIsoDate(value) ? value.slice(5) : undefined;
  const selected = includeYear ? (isIsoDate(value) ? value : undefined) : monthAndDay && `${LEAP_YEAR}-${monthAndDay}`;
  const fallback = includeYear ? today : `${LEAP_YEAR}${today.slice(4)}`;
  const shown = selected ?? (max && fallback > max ? max : min && fallback < min ? min : fallback);
  const shownYear = Number(shown.slice(0, 4));
  const startMonth = includeYear ? toDate(min ?? `${Math.min(year - YEARS_BACK, shownYear)}-01-01`) : new Date(LEAP_YEAR, 0);
  const endMonth = includeYear ? toDate(max ?? `${Math.max(year + YEARS_AHEAD, shownYear)}-12-01`) : new Date(LEAP_YEAR, 11);
  const todayAllowed = (!min || today >= min) && (!max || today <= max);

  function pick(iso: string) {
    onPick(includeYear ? iso : `--${iso.slice(5)}`);
  }

  function changeIncludeYear(next: boolean) {
    setIncludeYear(next);
    if (!next && monthAndDay) onValueChange(`--${monthAndDay}`);
  }

  return (
    <div className="mx-auto w-fit space-y-2">
      {optionalYear && (
        <div className="flex min-h-11 items-center justify-between gap-4 md:min-h-8">
          <Label htmlFor={yearId} className="text-sm font-medium">
            Include year
          </Label>
          <Switch id={yearId} checked={includeYear} onCheckedChange={changeIncludeYear} />
        </div>
      )}
      <Calendar
        key={String(includeYear)}
        mode="single"
        required
        autoFocus
        selected={selected ? toDate(selected) : undefined}
        onSelect={(date) => pick(localDateIso(date))}
        defaultMonth={toDate(shown)}
        startMonth={startMonth}
        endMonth={endMonth}
        disabled={includeYear ? [...(min ? [{ before: toDate(min) }] : []), ...(max ? [{ after: toDate(max) }] : [])] : undefined}
        captionLayout={includeYear ? "dropdown" : "dropdown-months"}
        hideWeekdays={!includeYear}
        showOutsideDays={includeYear}
        formatters={includeYear ? undefined : { formatYearDropdown: () => "" }}
        className="bg-transparent p-0 [--cell-size:--spacing(11)] md:[--cell-size:--spacing(9)]"
        classNames={{
          dropdown_root: "relative flex h-full items-center rounded-lg px-1.5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
          week: "mt-0.5 flex w-full",
        }}
      />
      <div className="flex justify-between">
        <Button type="button" variant="ghost" className="h-11 px-3 text-muted-foreground md:h-8" disabled={!value} onClick={() => onPick("")}>
          Clear
        </Button>
        {todayAllowed && (
          <Button type="button" variant="ghost" className="h-11 px-3 md:h-8" onClick={() => pick(today)}>
            Today
          </Button>
        )}
      </div>
    </div>
  );
}

type DatePickerProps = Omit<React.ComponentProps<typeof FormattedInput>, "format" | "isSignificant" | "mono" | "type" | "min" | "max" | "title"> & {
  min?: string;
  max?: string;
  optionalYear?: boolean;
  title?: string;
};

export function DatePicker({ value, onValueChange, min, max, optionalYear = false, title = "Choose a date", className, disabled, ...props }: DatePickerProps) {
  const [open, setOpen] = useState(false);

  function paste(event: React.ClipboardEvent<HTMLInputElement>) {
    const pasted = parseDateText(event.clipboardData.getData("text"), { optionalYear });
    if (!pasted) return;
    event.preventDefault();
    onValueChange(pasted);
  }

  return (
    <div className="relative">
      <FormattedInput
        inputMode="numeric"
        autoComplete="off"
        placeholder={optionalYear ? "dd-mm or dd-mm-yyyy" : "dd-mm-yyyy"}
        {...props}
        disabled={disabled}
        value={dateText(value)}
        format={formatDateText}
        isSignificant={isDigit}
        onValueChange={(text) => onValueChange(parseDateText(text, { optionalYear }) ?? text)}
        onPaste={paste}
        className={cn("pr-11 md:pr-9", className)}
      />
      <PickerOverlay
        open={open}
        onOpenChange={setOpen}
        title={title}
        trigger={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled}
            aria-label={title}
            className="absolute inset-y-0 right-0 h-full w-11 text-muted-foreground hover:text-foreground active:translate-y-0! md:w-9"
          >
            <CalendarDays aria-hidden />
          </Button>
        }
      >
        <DatePanel
          value={value}
          min={min && isIsoDate(min) ? min : undefined}
          max={max && isIsoDate(max) ? max : undefined}
          optionalYear={optionalYear}
          onValueChange={onValueChange}
          onPick={(next) => {
            onValueChange(next);
            setOpen(false);
          }}
        />
      </PickerOverlay>
    </div>
  );
}
