"use client";

import { createContext, use } from "react";

/** Shell actions that pages may trigger (e.g. the home page's search affordance). */
export interface ShellActions {
  openPalette: () => void;
  openQuickActions: () => void;
}

export const ShellContext = createContext<ShellActions | null>(null);

/** Shell actions; throws outside `<AppShell>` (a developer error). */
export function useShell(): ShellActions {
  const ctx = use(ShellContext);
  if (!ctx) throw new Error("useShell() must be used inside <AppShell>.");
  return ctx;
}
