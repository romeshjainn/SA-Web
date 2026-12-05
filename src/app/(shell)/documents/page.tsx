import type { Metadata } from "next";
import { DocumentsScreen, type DocumentsViewState } from "@/features/documents";

export const metadata: Metadata = { title: "Documents" };

const STATES: DocumentsViewState[] = ["empty", "loading", "error", "offline", "locked"];

/** Design review: `?state=empty|loading|error|offline|locked`, `?upload=1` opens the add flow. */
export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const raw = typeof sp.state === "string" ? sp.state : "";
  const state = (STATES as string[]).includes(raw) ? (raw as DocumentsViewState) : "ready";
  return <DocumentsScreen state={state} startUpload={sp.upload === "1"} />;
}
