"use client";

import { useId } from "react";
import type { SettingOption } from "@/lib/types";

type SegmentedChoiceProps<T extends string> = {
  label: string;
  options: (SettingOption & { value: T })[];
  value: T;
  onValueChange: (value: T) => void;
};

export function SegmentedChoice<T extends string>({ label, options, value, onValueChange }: SegmentedChoiceProps<T>) {
  const name = useId();

  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-lg border bg-muted p-0.5">
      {options.map((option) => {
        const Icon = option.icon;
        return (
          <label
            key={option.value}
            className="flex min-h-10 cursor-pointer items-center gap-1.5 rounded-md px-3 text-sm font-medium text-muted-foreground transition-[background-color,color,box-shadow] duration-150 select-none hover:text-foreground has-checked:bg-card has-checked:text-foreground has-checked:shadow-card has-focus-visible:ring-2 has-focus-visible:ring-ring md:min-h-7"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onValueChange(option.value)}
              className="sr-only"
            />
            {Icon && <Icon className="size-4" aria-hidden />}
            {option.label}
          </label>
        );
      })}
    </div>
  );
}
