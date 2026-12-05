import type { ReactNode } from "react";
import { SettingsAside } from "@/features/settings/ui/SettingsNav";

/** Two panes from 1024px: grouped settings nav on the left, the page on the right (index page: one pane). */
export default function SettingsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 sm:px-6 md:pt-10 lg:flex lg:gap-12">
      <SettingsAside />
      <div className="min-w-0 max-w-3xl flex-1">{children}</div>
    </div>
  );
}
