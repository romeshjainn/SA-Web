import type { Metadata } from "next";
import { NotesScreen, type NotesView, type NotesViewState } from "@/features/notes";

export const metadata: Metadata = { title: "Notes" };

const STATES: NotesViewState[] = ["empty", "loading", "error", "offline", "locked"];
const VIEWS: NotesView[] = ["notes", "ideas", "archive", "trash"];

/** Design review: `?state=empty|loading|error|offline|locked`, `?view=ideas|archive|trash`, `?note=<id>`, `?new=1`. */
export default async function NotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const s = typeof sp.state === "string" ? sp.state : "";
  const v = typeof sp.view === "string" ? sp.view : "";
  return (
    <NotesScreen
      state={(STATES as string[]).includes(s) ? (s as NotesViewState) : "ready"}
      initialView={(VIEWS as string[]).includes(v) ? (v as NotesView) : "notes"}
      initialNoteId={typeof sp.note === "string" ? sp.note : undefined}
      startNew={sp.new === "1"}
    />
  );
}
