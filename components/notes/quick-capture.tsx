"use client";

import { useState } from "react";
import { CornerDownLeft } from "lucide-react";
import { looksLikeUrl, NOTE_LIMITS } from "@/lib/notes";
import { Button } from "@/components/ui/button";
import { NoteTypeChip } from "@/components/notes/note-type-chip";

type QuickCaptureProps = {
  onCapture: (value: string, isUrl: boolean) => void;
};

export function QuickCapture({ onCapture }: QuickCaptureProps) {
  const [value, setValue] = useState("");
  const trimmed = value.trim();
  const isUrl = looksLikeUrl(trimmed);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed) return;
    onCapture(trimmed, isUrl);
    setValue("");
  }

  return (
    <form
      onSubmit={submit}
      className="flex items-center gap-1 rounded-xl border bg-card p-1.5 shadow-card transition-colors duration-150 focus-within:border-ring/60 focus-within:ring-2 focus-within:ring-ring/20"
    >
      <NoteTypeChip type={isUrl ? "link" : "note"} className="size-9" />
      <label htmlFor="quick-capture" className="sr-only">
        Jot a note or paste a link
      </label>
      <textarea
        id="quick-capture"
        rows={1}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.currentTarget.form?.requestSubmit();
        }}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Jot a note or paste a link…"
        maxLength={NOTE_LIMITS.content}
        enterKeyHint="done"
        autoComplete="off"
        className="field-sizing-content max-h-32 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-base outline-none placeholder:text-muted-foreground md:min-h-9 md:py-2 md:text-sm"
      />
      {trimmed && (
        <span className="hidden text-xs text-muted-foreground sm:inline" aria-live="polite">
          {isUrl ? "Saves as link" : "Saves as note"}
        </span>
      )}
      <Button type="submit" disabled={!trimmed} className="h-11 shrink-0 px-3 md:h-8">
        <CornerDownLeft aria-hidden />
        Save
      </Button>
    </form>
  );
}
