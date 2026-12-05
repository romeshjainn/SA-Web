import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findAccount } from "@/design-data/banks";
import { AccountDetail } from "@/features/banks/ui/AccountDetail";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: findAccount(id)?.nickname ?? "Bank account" };
}

export default async function BankAccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const account = findAccount(id);
  if (!account) notFound();
  return <AccountDetail account={account} />;
}
