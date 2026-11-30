import type { Metadata } from "next";
import { NotesView } from "@/components/notes/notes-view";

export const metadata: Metadata = { title: "Notes" };

export default async function NotesPage({ searchParams }: PageProps<"/notes">) {
  const { id, new: isNew } = await searchParams;
  return <NotesView initialId={typeof id === "string" ? id : undefined} startAdding={isNew === "1"} />;
}
