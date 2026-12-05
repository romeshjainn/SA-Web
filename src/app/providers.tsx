"use client";

import type { ReactNode } from "react";
import { AnnouncerProvider } from "@/design-system/a11y";
import { ToastProvider } from "@/design-system/overlays";
import { ThemeProvider } from "@/design-system/theme";
import { PwaClient } from "@/pwa";

/**
 * App-wide client providers, mounted once by the root layout: theme (keeps html[data-theme] in
 * sync after the no-flash bootstrap script), the screen-reader announcer, toasts, and the PWA
 * client (service-worker registration + update banner).
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AnnouncerProvider>
        <ToastProvider>
          {children}
          <PwaClient />
        </ToastProvider>
      </AnnouncerProvider>
    </ThemeProvider>
  );
}
