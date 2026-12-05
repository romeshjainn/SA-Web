import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeftIcon } from "@/design-system/icons";
import { SharingView } from "./SharingView";

export const metadata: Metadata = { title: "Sharing and emergency access" };

type ViewState = "ready" | "empty" | "loading" | "error";

export default async function SharingPage({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams;
  const view: ViewState = state === "empty" || state === "loading" || state === "error" ? state : "ready";

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-24 sm:px-6 lg:pt-10">
      <Link
        href="/settings"
        className="inline-flex min-h-touch items-center gap-1 rounded-sm text-sm text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-focus"
      >
        <ChevronLeftIcon size={16} />
        Settings
      </Link>
      <header className="mt-2 mb-8">
        <h1 className="font-display text-3xl text-text">Sharing</h1>
        <p className="mt-2 max-w-prose text-muted">
          Choose who can reach your vault in an emergency, and keep track of every item you have shared by link.
        </p>
      </header>
      <SharingView state={view} />
    </div>
  );
}
