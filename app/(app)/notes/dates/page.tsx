import type { Metadata } from "next";
import { ImportantDatesView } from "@/components/important-dates/important-dates-view";

export const metadata: Metadata = { title: "Bills & dates" };

export default async function ImportantDatesPage({ searchParams }: PageProps<"/notes/dates">) {
  const { id, new: isNew } = await searchParams;
  return <ImportantDatesView initialId={typeof id === "string" ? id : undefined} startAdding={isNew === "1" || isNew === "bill"} startAsBill={isNew === "bill"} />;
}
