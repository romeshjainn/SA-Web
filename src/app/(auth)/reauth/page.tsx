import type { Metadata } from "next";
import { readAuthState } from "@/design-data/auth";
import { ReauthPreview } from "./ReauthPreview";

export const metadata: Metadata = { title: "Confirm it's you" };

/** Design preview for the step-up dialog. ?state=wrong-password shows the error state. */
export default async function ReauthPage({ searchParams }: { searchParams: Promise<{ state?: string | string[] }> }) {
  const { state } = await searchParams;
  return <ReauthPreview invalid={readAuthState(state) === "wrong-password"} />;
}
