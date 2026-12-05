"use client";

import Link from "next/link";
import { LogoMark } from "./LogoMark";
import { SyncStatusPill } from "@/design-system/states";
import { SearchTrigger } from "./SearchTrigger";
import { AccountMenu } from "./ShellChrome";

/**
 * Top bar. Mobile: the mark + wordmark only (search lives in the bottom bar).
 * ≥ 768px: the search trigger ("Search  Ctrl K") that opens the command palette.
 */
export function TopBar({ onSearch }: { onSearch: () => void }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6 md:h-16 lg:px-10">
        <Link
          href="/"
          aria-label="Personal Vault, home"
          className="-ml-1 flex min-h-touch items-center gap-2.5 rounded-md px-1 md:hidden"
        >
          <LogoMark className="size-7" />
          <span aria-hidden="true" className="font-display text-lg font-semibold tracking-tight">
            Vault
          </span>
        </Link>
        <div className="hidden w-full max-w-md md:block">
          <SearchTrigger onOpen={onSearch} />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <SyncStatusPill status="online" />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}
