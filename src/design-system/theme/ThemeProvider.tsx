"use client";

import { createContext, use, useCallback, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import type { ResolvedTheme, ThemePreference } from "./theme-script";
import {
  applyTheme,
  readSystemDark,
  readThemePreference,
  resolveTheme,
  subscribeSystemDark,
  subscribeThemePreference,
  writeThemePreference,
} from "./theme-store";

export interface ThemeContextValue {
  /** What the person chose: follow the OS, or a fixed theme. */
  preference: ThemePreference;
  /** The theme actually applied to html[data-theme]. */
  resolved: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const serverPreference = (): ThemePreference => "system";
const serverSystemDark = () => false;

/**
 * Owns the theme at runtime. The no-flash bootstrap script (theme-script.ts) sets the first paint;
 * this provider keeps html[data-theme] correct afterwards: preference changes, OS scheme changes
 * while on "system", and changes made in other tabs (`storage` event).
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const preference = useSyncExternalStore(subscribeThemePreference, readThemePreference, serverPreference);
  const systemDark = useSyncExternalStore(subscribeSystemDark, readSystemDark, serverSystemDark);
  const resolved = resolveTheme(preference, systemDark);

  useEffect(() => {
    // Read the live values (not the hydration snapshot) so the first effect never flips the
    // theme the bootstrap script already applied.
    applyTheme(resolveTheme(readThemePreference(), readSystemDark()));
  }, [resolved]);

  const setPreference = useCallback((next: ThemePreference) => writeThemePreference(next), []);

  const value = useMemo<ThemeContextValue>(
    () => ({ preference, resolved, setPreference }),
    [preference, resolved, setPreference],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const context = use(ThemeContext);
  if (!context) throw new Error("useTheme must be used inside <ThemeProvider>.");
  return context;
}
