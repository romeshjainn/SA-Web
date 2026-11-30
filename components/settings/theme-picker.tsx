"use client";

import { useSyncExternalStore } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

const subscribe = () => () => {};

export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const current = mounted ? theme : undefined;

  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-2 p-4 md:gap-3 md:p-5">
      {themes.map((item) => {
        const Icon = item.icon;
        return (
          <label
            key={item.value}
            className="group flex cursor-pointer flex-col items-center gap-2 rounded-lg border bg-card px-2 py-4 shadow-card transition-[border-color,box-shadow,background-color] duration-150 hover:border-foreground/20 has-checked:border-primary has-checked:bg-primary/5 has-checked:ring-1 has-checked:ring-primary has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name="theme"
              value={item.value}
              checked={current === item.value}
              onChange={() => setTheme(item.value)}
              className="sr-only"
            />
            <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors duration-150 group-has-checked:bg-primary/10 group-has-checked:text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="flex items-center gap-1 text-sm font-medium">
              {item.label}
              <Check className="size-3.5 text-primary opacity-0 transition-opacity duration-150 group-has-checked:opacity-100" aria-hidden />
            </span>
          </label>
        );
      })}
    </div>
  );
}
