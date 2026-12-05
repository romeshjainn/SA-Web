import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeftIcon } from "@/design-system/icons";
import { SyncView } from "./SyncView";

export const metadata: Metadata = { title: "Sync and offline" };

export type SyncViewState = "ready" | "empty" | "loading" | "error" | "offline";

export default async function SyncPage({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams;
  const view: SyncViewState =
    state === "empty" || state === "loading" || state === "error" || state === "offline" ? state : "ready";

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-6 pb-24 sm:px-6 lg:pt-10">
      <Link
        href="/settings"
        className="inline-flex min-h-touch items-center gap-1 rounded-sm text-sm text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-focus"
      >
        <ChevronLeftIcon size={16} />
        Settings
      </Link>
      <header className="mt-2 mb-8">
        <h1 className="font-display text-3xl text-text">Sync and offline</h1>
        <p className="mt-2 max-w-prose text-muted">
          Changes are encrypted on this device before they sync. You can keep working offline; edits wait here until
          you reconnect.
        </p>
      </header>
      <SyncView state={view} />
    </div>
  );
}
