"use client";

import { useState } from "react";
import { Button } from "@/design-system/primitives";
import { CheckIcon, CopyIcon, DownloadIcon, FileIcon } from "@/design-system/icons";

export interface RecoveryKeyBlockProps {
  groups: readonly string[];
  label?: string;
}

type Action = "copy" | "download" | "print";

const messages: Record<Action, string> = {
  copy: "Copied. Paste it somewhere safe, then clear your clipboard.",
  download: "Saved as personal-vault-recovery-key.txt.",
  print: "Print dialog opened.",
};

/**
 * The recovery key in 4-character mono groups with copy, download and print.
 * Design-only: actions just show their confirmation; nothing touches the clipboard or disk.
 */
export function RecoveryKeyBlock({ groups, label = "Recovery key" }: RecoveryKeyBlockProps) {
  const [done, setDone] = useState<Action | null>(null);

  return (
    <section aria-label={label}>
      <div className="rounded-lg border border-border-strong bg-raised p-5 sm:p-6">
        <p className="mb-4 flex items-center justify-between text-xs uppercase tracking-[0.14em] text-subtle">
          <span>{label}</span>
          <span className="font-mono normal-case tracking-normal">{groups.length * 4} characters</span>
        </p>
        <ol className="grid grid-cols-3 gap-x-4 gap-y-3 font-mono text-lg tabular-nums tracking-[0.12em] text-text sm:grid-cols-4">
          {groups.map((g, i) => (
            <li key={i} className="flex items-baseline gap-2">
              <span aria-hidden="true" className="w-4 text-right text-xs tracking-normal text-subtle">
                {i + 1}
              </span>
              <span>{g}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Button
          variant="secondary"
          leadingIcon={done === "copy" ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
          onClick={() => setDone("copy")}
        >
          {done === "copy" ? "Copied" : "Copy"}
        </Button>
        <Button variant="secondary" leadingIcon={<DownloadIcon size={18} />} onClick={() => setDone("download")}>
          Download
        </Button>
        <Button variant="secondary" leadingIcon={<FileIcon size={18} />} onClick={() => setDone("print")}>
          Print
        </Button>
      </div>
      <p className="mt-3 min-h-5 text-sm text-muted" aria-live="polite">
        {done ? messages[done] : ""}
      </p>
    </section>
  );
}
