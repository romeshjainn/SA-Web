import type { Metadata } from "next";
import { PasswordsScreen, type PasswordsViewState } from "@/features/passwords/ui/PasswordsScreen";

export const metadata: Metadata = { title: "Passwords" };

const STATES: PasswordsViewState[] = ["empty", "loading", "error", "offline", "locked"];

/** Design preview (ADR-0006): `?state=empty|loading|error|offline|locked` renders that state. */
export default async function PasswordsPage({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams;
  const view = STATES.find((s) => s === state) ?? "ready";
  return <PasswordsScreen state={view} />;
}
