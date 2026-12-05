"use client";

import type { ThemePreference } from "./theme-script";
import { useTheme } from "./ThemeProvider";
import { SegmentedRadio, type SegmentedOption } from "./SegmentedRadio";
import { MonitorIcon, MoonIcon, SunIcon } from "@/design-system/icons";

const OPTIONS: readonly SegmentedOption<ThemePreference>[] = [
  { value: "system", label: "System", icon: <MonitorIcon size={18} /> },
  { value: "light", label: "Light", icon: <SunIcon size={18} /> },
  { value: "dark", label: "Dark", icon: <MoonIcon size={18} /> },
];

export interface ThemeToggleProps {
  /** Hide the visible labels (icons only) for tight spaces such as a top bar. */
  iconOnly?: boolean;
  className?: string;
}

/** System / Light / Dark segmented control. Must be rendered inside <ThemeProvider>. */
export function ThemeToggle({ iconOnly = false, className }: ThemeToggleProps) {
  const { preference, setPreference } = useTheme();
  return (
    <SegmentedRadio
      label="Theme"
      value={preference}
      options={OPTIONS}
      onChange={setPreference}
      iconOnly={iconOnly}
      className={className}
    />
  );
}
