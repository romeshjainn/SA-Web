import type { Metadata } from "next";
import { readAuthState } from "@/design-data/auth";
import { LoginForm } from "@/shared/ui/auth/LoginForm";

export const metadata: Metadata = { title: "Log in" };

/** Preview states: ?state=wrong-password | rate-limited */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ state?: string | string[] }> }) {
  const { state } = await searchParams;
  const s = readAuthState(state);
  return <LoginForm key={s ?? "default"} state={s} />;
}
