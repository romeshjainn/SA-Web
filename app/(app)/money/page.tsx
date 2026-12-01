import type { Metadata } from "next";
import { MoneyOverviewView } from "@/components/money/money-overview-view";

export const metadata: Metadata = { title: "Money" };

export default async function MoneyPage({ searchParams }: PageProps<"/money">) {
  const { new: isNew } = await searchParams;
  return <MoneyOverviewView startAdding={isNew === "1"} />;
}
