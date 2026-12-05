import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeftIcon } from "@/design-system/icons";
import { StatesGallery } from "./StatesGallery";

export const metadata: Metadata = { title: "App states" };

export default function StatesPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-24 sm:px-6 lg:pt-10">
      <Link
        href="/settings"
        className="inline-flex min-h-touch items-center gap-1 rounded-sm text-sm text-muted hover:text-text focus-visible:outline-2 focus-visible:outline-focus"
      >
        <ChevronLeftIcon size={16} />
        Settings
      </Link>
      <header className="mt-2 mb-8">
        <h1 className="font-display text-3xl text-text">App states</h1>
        <p className="mt-2 max-w-prose text-muted">
          Every message the app can show when something isn’t normal, in one place. Each one says what happened and what
          to do next.
        </p>
      </header>
      <StatesGallery />
    </div>
  );
}
