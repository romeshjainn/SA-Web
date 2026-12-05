import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CardDetail } from "@/features/cards";
import { findCard } from "@/design-data/cards";

export const metadata: Metadata = { title: "Card" };

const TABS = ["overview", "payments", "emis", "rewards", "details"];

export default async function CardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const card = findCard(id);
  if (!card) notFound();
  const tab = typeof sp.tab === "string" && TABS.includes(sp.tab) ? sp.tab : "overview";
  return <CardDetail key={`${id}-${tab}`} card={card} initialTab={tab} />;
}
