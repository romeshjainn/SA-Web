"use client";

import Link from "next/link";
import { DirectionSwitcher, ThemeToggle } from "@/design-system/theme";
import { LogoMark } from "@/shared/ui/shell";

/** Style-page toolbar: theme and (forced) design-direction switchers, sticky from 768px. */
export function DesignToolbar() {
  return (
    <header className="border-b border-border bg-surface md:sticky md:top-0 md:z-30">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-10">
        <Link href="/" aria-label="Personal Vault, home" className="flex min-h-touch items-center gap-2.5 rounded-md">
          <LogoMark className="size-7" />
          <span aria-hidden="true" className="font-display text-lg font-semibold tracking-tight">
            Vault
          </span>
        </Link>
        {/* Phones: mark + theme on the first row, the direction switcher full-width below it. */}
        <div className="order-last w-full overflow-x-auto sm:order-none sm:ml-auto sm:w-auto">
          <DirectionSwitcher force className="whitespace-nowrap" />
        </div>
        <ThemeToggle iconOnly className="ml-auto sm:ml-0" />
      </div>
    </header>
  );
}
