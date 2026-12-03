"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { FileText, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DocumentFile } from "@/lib/types";
import { PdfPages } from "@/components/files/pdf-pages";
import { useFilePreview } from "@/components/files/use-file-preview";

type FileThumbnailProps = { file: DocumentFile; className?: string };

function useIsSeen(element: Element | null) {
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!element || seen) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setSeen(true);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [element, seen]);

  return seen;
}

export function FileThumbnail({ file, className }: FileThumbnailProps) {
  const [element, setElement] = useState<HTMLSpanElement | null>(null);
  const [brokenUrl, setBrokenUrl] = useState("");
  const seen = useIsSeen(element);
  const { state } = useFilePreview(seen ? file : undefined);
  const Icon = file.kind === "pdf" ? FileText : ImageIcon;
  const icon = <Icon className="size-4" aria-hidden />;

  let content: React.ReactNode = icon;
  if (state.status === "ready" && state.previewable && state.url !== brokenUrl) {
    const { url } = state;
    content =
      state.kind === "pdf" ? (
        <PdfPages blob={state.blob} name={file.name} thumbnail={icon} className="self-start" />
      ) : (
        <Image src={url} alt="" fill unoptimized sizes="56px" onError={() => setBrokenUrl(url)} className="object-cover" />
      );
  }

  return (
    <span
      ref={setElement}
      aria-hidden
      className={cn("relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-subtle text-muted-foreground", className)}
    >
      {content}
    </span>
  );
}
