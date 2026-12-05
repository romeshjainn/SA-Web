import type { Metadata } from "next";
import { readAuthState } from "@/design-data/auth";
import { UnlockForm } from "@/shared/ui/auth/UnlockForm";

export const metadata: Metadata = { title: "Locked" };

/** Preview states: ?state=wrong-password | rate-limited */
export default async function UnlockPage({ searchParams }: { searchParams: Promise<{ state?: string | string[] }> }) {
  const { state } = await searchParams;
  const s = readAuthState(state);
  return <UnlockForm key={s ?? "default"} state={s} />;
}
