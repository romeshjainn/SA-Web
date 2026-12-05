import type { Metadata } from "next";
import { MoneyScreen } from "@/features/money";
import { readViewState } from "@/shared/ui/patterns/d5-page";

export const metadata: Metadata = { title: "Money" };

export default async function MoneyPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const state = readViewState(sp.state);
  const add = sp.add === "bank" || sp.add === "wallet" || sp.add === "investment" ? sp.add : null;
  return <MoneyScreen key={`${state}-${String(sp.update)}-${add}`} state={state} initialUpdateOpen={sp.update === "1"} initialAdding={add} />;
}
