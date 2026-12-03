"use client";

import type { DocumentFile } from "@/lib/types";
import { FilePreviewFrame } from "@/components/files/file-preview-frame";
import { FileViewerDialog } from "@/components/files/file-viewer-dialog";
import { useFilePreview } from "@/components/files/use-file-preview";

type FileViewerProps = {
  files: DocumentFile[];
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
};

function ViewerFile({ file }: { file: DocumentFile }) {
  return <FilePreviewFrame file={file} preview={useFilePreview(file)} />;
}

export function FileViewer({ files, activeId, onActiveChange }: FileViewerProps) {
  return (
    <FileViewerDialog
      items={files}
      activeId={files.some((file) => file.id === activeId) ? activeId : null}
      onActiveChange={onActiveChange}
      renderItem={(id) => {
        const file = files.find((item) => item.id === id);
        return file && <ViewerFile key={id} file={file} />;
      }}
    />
  );
}
