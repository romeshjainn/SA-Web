import type { ReactNode } from "react";
import { AppShell } from "@/shared/ui/shell";

/** Every signed-in app page renders inside the responsive shell (nav, top bar, palette). */
export default function ShellLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <AppShell>{children}</AppShell>;
}
