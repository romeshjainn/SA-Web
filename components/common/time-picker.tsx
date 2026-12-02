"use client";

import { useState } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { inputClass } from "@/components/common/form-field";
import { PickerOverlay } from "@/components/common/picker-overlay";

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5);
const DEFAULT_TIME = "09:00";

type Period = "am" | "pm";

const pad = (value: number) => String(value).padStart(2, "0");

function split(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return { hour: hour % 12 || 12, minute, period: (hour >= 12 ? "pm" : "am") as Period };
}

function join(hour: number, minute: number, period: Period) {
  return `${pad((hour % 12) + (period === "pm" ? 12 : 0))}:${pad(minute)}`;
}

type NumberBoxProps = { label: string; value: number; min: number; max: number; onChange: (value: number) => void };

function NumberBox({ label, value, min, max, onChange }: NumberBoxProps) {
  const [text, setText] = useState<string | null>(null);

  return (
    <Input
      aria-label={label}
      inputMode="numeric"
      autoComplete="off"
      maxLength={2}
      value={text ?? pad(value)}
      onFocus={(event) => event.currentTarget.select()}
      onChange={(event) => {
        const next = event.target.value.replace(/\D/g, "").slice(0, 2);
        setText(next);
        if (next !== "" && Number(next) >= min && Number(next) <= max) onChange(Number(next));
      }}
      onBlur={() => setText(null)}
      onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
      className={cn(inputClass, "text-center font-mono tabular-nums")}
    />
  );
}

type ChoiceGridProps = { label: string; options: number[]; value: number; format: (value: number) => string; onPick: (value: number) => void };

function ChoiceGrid({ label, options, value, format, onPick }: ChoiceGridProps) {
  return (
    <div role="group" aria-label={label} className="space-y-1">
      <p aria-hidden className="text-xs font-medium text-muted-foreground">
        {label}
      </p>
      <div className="grid grid-cols-6 gap-1">
        {options.map((option) => (
          <Button
            key={option}
            type="button"
            variant={option === value ? "default" : "ghost"}
            aria-pressed={option === value}
            className="h-11 px-0 font-mono tabular-nums md:h-8"
            onClick={() => onPick(option)}
          >
            {format(option)}
          </Button>
        ))}
      </div>
    </div>
  );
}

type TimePanelProps = { value: string; onValueChange: (value: string) => void; onClose: () => void };

function TimePanel({ value, onValueChange, onClose }: TimePanelProps) {
  const { hour, minute, period } = split(value || DEFAULT_TIME);
  const periodClass = "h-11 px-3! data-[state=on]:bg-primary data-[state=on]:text-primary-foreground md:h-9";

  return (
    <div className="space-y-3 md:w-64">
      <div className="grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
        <NumberBox label="Hour" value={hour} min={1} max={12} onChange={(next) => onValueChange(join(next, minute, period))} />
        <span aria-hidden className="font-mono text-muted-foreground">
          :
        </span>
        <NumberBox label="Minute" value={minute} min={0} max={59} onChange={(next) => onValueChange(join(hour, next, period))} />
        <ToggleGroup
          type="single"
          variant="outline"
          spacing={0}
          aria-label="AM or PM"
          value={period}
          onValueChange={(next) => next && onValueChange(join(hour, minute, next as Period))}
        >
          <ToggleGroupItem value="am" className={periodClass}>
            AM
          </ToggleGroupItem>
          <ToggleGroupItem value="pm" className={periodClass}>
            PM
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <ChoiceGrid label="Hour" options={HOURS} value={hour} format={String} onPick={(next) => onValueChange(join(next, minute, period))} />
      <ChoiceGrid label="Minute" options={MINUTES} value={minute} format={pad} onPick={(next) => onValueChange(join(hour, next, period))} />
      <div className="flex justify-between">
        <Button
          type="button"
          variant="ghost"
          className="h-11 px-3 text-muted-foreground md:h-8"
          disabled={!value}
          onClick={() => {
            onValueChange("");
            onClose();
          }}
        >
          Clear
        </Button>
        <Button
          type="button"
          className="h-11 px-4 md:h-8"
          onClick={() => {
            if (!value) onValueChange(DEFAULT_TIME);
            onClose();
          }}
        >
          Done
        </Button>
      </div>
    </div>
  );
}

type TimePickerProps = Omit<React.ComponentProps<typeof Button>, "value" | "onChange" | "title"> & {
  value: string;
  onValueChange: (value: string) => void;
  title?: string;
};

export function TimePicker({ value, onValueChange, title = "Choose a time", className, ...props }: TimePickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <PickerOverlay
      open={open}
      onOpenChange={setOpen}
      title={title}
      trigger={
        <Button
          type="button"
          variant="outline"
          {...props}
          className={cn(
            inputClass,
            "w-full justify-between border-input bg-transparent px-2.5 font-mono font-normal tabular-nums dark:bg-input/30",
            !value && "font-sans text-muted-foreground",
            className
          )}
        >
          {value ? formatTime(value) : "Add time"}
          <Clock className="text-muted-foreground" aria-hidden />
        </Button>
      }
    >
      <TimePanel value={value} onValueChange={onValueChange} onClose={() => setOpen(false)} />
    </PickerOverlay>
  );
}
