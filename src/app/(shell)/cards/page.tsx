import type { Metadata } from "next";
import { CardsScreen, type CardsViewState } from "@/features/cards";

export const metadata: Metadata = { title: "Cards" };

const STATES: CardsViewState[] = ["empty", "loading", "error", "offline", "locked"];

export default async function CardsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const state = STATES.find((s) => s === sp.state) ?? "ready";
  const tab = sp.tab === "credit" ? "credit" : "debit";
  return <CardsScreen key={`${state}-${tab}`} state={state} initialTab={tab} initialAdding={sp.add === "1"} />;
}
