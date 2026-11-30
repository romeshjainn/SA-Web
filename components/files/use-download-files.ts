"use client";

import { toast } from "sonner";
import { attachmentBlob, downloadAttachment } from "@/lib/files/attachments";
import type { DocumentFile } from "@/lib/types";
import { plural } from "@/lib/format";
import { storedFileRef } from "@/components/files/attachment-ref";
import { saveObjectUrl } from "@/components/files/save-file";
import { useFilesContext } from "@/components/files/use-files-context";

const REVOKE_AFTER_MS = 30_000;

export function useDownloadFiles() {
  const { userId, vaultKey, supabase } = useFilesContext();

  return async function downloadFiles(files: DocumentFile[]) {
    const stored = files.flatMap((file) => {
      const ref = storedFileRef(file);
      return ref ? [{ file, ref }] : [];
    });
    if (!stored.length) {
      toast.error("No files to download", { description: "There are no uploaded files here yet." });
      return;
    }
    if (!userId || !vaultKey) {
      toast.error("Unlock your vault to download");
      return;
    }
    const toastId = toast.loading(`Downloading ${plural(stored.length, "file")}`);
    let saved = 0;
    for (const { file, ref } of stored) {
      try {
        const decrypted = await downloadAttachment({ attachment: ref, userId, vaultKey, supabase });
        const url = URL.createObjectURL(attachmentBlob(decrypted));
        saveObjectUrl(url, file.name);
        setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
        saved++;
      } catch {
        continue;
      }
    }
    if (saved === stored.length) toast.success(`Saved ${plural(saved, "file")}`, { id: toastId });
    else
      toast.error(saved ? `Saved ${saved} of ${stored.length} files` : "Download failed", {
        id: toastId,
        description: "Check your connection and try again.",
      });
  };
}
