import type { Metadata } from "next";
import { InvestmentsWalletsView } from "@/components/money/investments-wallets-view";

export const metadata: Metadata = { title: "Investments / Wallets" };

export default async function InvestmentsWalletsPage({ searchParams }: PageProps<"/investments-wallets">) {
  const { new: isNew } = await searchParams;
  return <InvestmentsWalletsView startAdding={isNew === "1"} />;
}
