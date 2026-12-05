import type { Metadata } from "next";
import { readAuthState } from "@/design-data/auth";
import { RecoverFlow } from "@/shared/ui/auth/RecoverFlow";

export const metadata: Metadata = { title: "Recover your vault" };

/** Preview states: ?state=wrong-password (wrong recovery key) | rate-limited */
export default async function RecoverPage({ searchParams }: { searchParams: Promise<{ state?: string | string[] }> }) {
  const { state } = await searchParams;
  const s = readAuthState(state);
  return <RecoverFlow key={s ?? "default"} state={s} />;
}
