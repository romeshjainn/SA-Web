import type { Metadata } from "next";
import { SearchResults } from "@/features/search/ui/SearchResults";

export const metadata: Metadata = { title: "Search" };

/** Full search results, grouped by module. `?q=` pre-fills the query; `?state=empty` shows an empty vault. */
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { q, state } = await searchParams;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-8 sm:px-6 md:pt-12">
      <h1 className="font-display text-3xl font-semibold tracking-tight text-text">Search</h1>
      <div className="mt-6">
        <SearchResults initialQuery={typeof q === "string" ? q : ""} forceEmpty={state === "empty"} />
      </div>
    </div>
  );
}
