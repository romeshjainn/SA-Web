import type { Metadata } from "next";
import { PasswordsView } from "@/components/passwords/passwords-view";

export const metadata: Metadata = { title: "Passwords" };

export default async function PasswordsPage({ searchParams }: PageProps<"/passwords">) {
  const { id, new: isNew } = await searchParams;
  return <PasswordsView initialId={typeof id === "string" ? id : undefined} startAdding={isNew === "1"} />;
}
