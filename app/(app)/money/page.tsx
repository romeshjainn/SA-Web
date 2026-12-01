import type { Metadata } from "next";
import { MoneyOverviewView } from "@/components/money/money-overview-view";

export const metadata: Metadata = { title: "Total Money" };

export default function MoneyPage() {
  return <MoneyOverviewView />;
}
