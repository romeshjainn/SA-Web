import type { Metadata } from "next";
import Link from "next/link";
import { AlertIcon, ChevronRightIcon } from "@/design-system/icons";
import { SettingsIndexList } from "@/features/settings/ui/SettingsNav";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsIndexPage() {
  return (
    <>
      <h1 className="mb-6 font-display text-3xl font-semibold tracking-tight text-text">Settings</h1>

      <Link
        href="/settings/backup"
        className="mb-8 flex min-h-touch items-center gap-3 rounded-md bg-warning-soft py-2 pr-3 pl-4 text-sm text-text hover:underline"
      >
        <AlertIcon size={18} className="shrink-0 text-warning" />
        <span className="min-w-0 flex-1">Your last backup was 54 days ago</span>
        <ChevronRightIcon size={16} className="shrink-0 text-muted" />
      </Link>

      <SettingsIndexList />
    </>
  );
}
