import type { Metadata } from "next";
import { DocumentsView } from "@/components/documents/documents-view";

export const metadata: Metadata = { title: "Documents" };

export default async function DocumentsPage({ searchParams }: PageProps<"/documents">) {
  const { id, new: isNew } = await searchParams;
  return <DocumentsView initialId={typeof id === "string" ? id : undefined} startAdding={isNew === "1"} />;
}
