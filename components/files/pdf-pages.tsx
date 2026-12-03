"use client";

import { useEffect, useRef, useState } from "react";
import type { PDFDocumentLoadingTask, PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import { FileX2, Loader2, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type PdfPagesProps = {
  blob: Blob;
  name: string;
  className?: string;
  thumbnail?: React.ReactNode;
};

type Password = { wrong: boolean; attempt: number; submit: (value: string) => void };

const MAX_CANVAS_WIDTH = 2400;
const PLACEHOLDER_WIDTH = 60;

async function openPdf(blob: Blob) {
  const [pdfjs, bytes] = await Promise.all([import("pdfjs-dist/legacy/build/pdf.mjs"), blob.arrayBuffer()]);
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  return {
    task: pdfjs.getDocument({ data: new Uint8Array(bytes), wasmUrl: "/pdfjs/wasm/" }),
    wrongPassword: pdfjs.PasswordResponses.INCORRECT_PASSWORD,
  };
}

function PdfPage({ pdf, number, label }: { pdf: PDFDocumentProxy; number: number; label: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let stopped = false;
    let near = false;
    let drawnWidth = 0;
    let running: RenderTask | null = null;

    const draw = async () => {
      const shown = canvas.clientWidth;
      if (!near || !shown || stopped) return;
      const width = Math.min(MAX_CANVAS_WIDTH, Math.round(shown * window.devicePixelRatio));
      if (width === drawnWidth) return;
      drawnWidth = width;
      running?.cancel();
      const page = await pdf.getPage(number);
      if (stopped || drawnWidth !== width) return;
      const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
      const buffer = document.createElement("canvas");
      buffer.width = Math.floor(viewport.width);
      buffer.height = Math.floor(viewport.height);
      const task = page.render({ canvas: buffer, viewport });
      running = task;
      await task.promise;
      if (stopped || drawnWidth !== width) return;
      canvas.width = buffer.width;
      canvas.height = buffer.height;
      canvas.getContext("2d")?.drawImage(buffer, 0, 0);
    };

    const start = () =>
      void draw().catch((error: unknown) => {
        const cancelled = error instanceof Error && error.name === "RenderingCancelledException";
        if (!stopped && !cancelled) setFailed(true);
      });

    const release = () => {
      running?.cancel();
      if (!drawnWidth) return;
      drawnWidth = 0;
      const ratio = canvas.height / canvas.width;
      canvas.width = PLACEHOLDER_WIDTH;
      canvas.height = Math.round(PLACEHOLDER_WIDTH * ratio);
    };

    const visibility = new IntersectionObserver(
      ([entry]) => {
        near = entry.isIntersecting;
        if (near) start();
        else release();
      },
      { rootMargin: "600px" },
    );
    const size = new ResizeObserver(start);
    visibility.observe(canvas);
    size.observe(canvas);
    return () => {
      stopped = true;
      visibility.disconnect();
      size.disconnect();
      running?.cancel();
    };
  }, [pdf, number]);

  return (
    <>
      <canvas ref={canvasRef} role="img" aria-label={label} width={60} height={85} className="block h-auto w-full bg-white" />
      {failed && <p className="py-2 text-center text-xs text-muted-foreground">Page {number} couldn&apos;t be shown.</p>}
    </>
  );
}

function PasswordPrompt({ password }: { password: Password }) {
  const [value, setValue] = useState("");

  return (
    <div className="m-auto w-full max-w-72 space-y-3 rounded-xl border bg-card p-4 text-card-foreground">
      <p className="flex items-center gap-2 text-sm font-medium">
        <Lock className="size-4 text-muted-foreground" aria-hidden />
        This PDF has a password
      </p>
      <Input
        type="password"
        value={value}
        aria-label="PDF password"
        aria-invalid={password.wrong || undefined}
        autoComplete="off"
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (value) password.submit(value);
        }}
        className="h-11 md:h-9"
      />
      {password.wrong && (
        <p role="alert" className="text-xs text-destructive">
          That password didn&apos;t work. Try again.
        </p>
      )}
      <Button type="button" className="h-11 w-full md:h-9" disabled={!value} onClick={() => password.submit(value)}>
        Open PDF
      </Button>
    </div>
  );
}

export function PdfPages({ blob, name, className, thumbnail }: PdfPagesProps) {
  const [pdf, setPdf] = useState<{ blob: Blob; document: PDFDocumentProxy } | null>(null);
  const [password, setPassword] = useState<Password | null>(null);
  const [failedBlob, setFailedBlob] = useState<Blob | null>(null);
  const isThumbnail = thumbnail !== undefined;

  useEffect(() => {
    let stopped = false;
    let task: PDFDocumentLoadingTask | null = null;
    let attempt = 0;
    openPdf(blob)
      .then(async (opened) => {
        task = opened.task;
        if (stopped) {
          void task.destroy();
          return;
        }
        task.onPassword = (submit: (value: string) => void, reason: number) => {
          if (stopped) return;
          if (isThumbnail) {
            setFailedBlob(blob);
            return;
          }
          attempt += 1;
          setPassword({ submit, attempt, wrong: reason === opened.wrongPassword });
        };
        const document = await task.promise;
        if (stopped) return;
        setPassword(null);
        setPdf({ blob, document });
      })
      .catch(() => {
        if (!stopped) setFailedBlob(blob);
      });
    return () => {
      stopped = true;
      void task?.destroy();
    };
  }, [blob, isThumbnail]);

  if (failedBlob === blob) {
    if (isThumbnail) return thumbnail;
    return (
      <div className="m-auto flex flex-col items-center px-4 text-center" role="alert">
        <FileX2 className="size-5 text-muted-foreground" aria-hidden />
        <p className="mt-2 text-sm font-medium">This PDF couldn&apos;t be opened</p>
        <p className="text-xs text-muted-foreground">You can still download it.</p>
      </div>
    );
  }

  if (pdf?.blob === blob) {
    const pages = isThumbnail ? 1 : pdf.document.numPages;
    return (
      <div className={cn("w-full space-y-2", className)}>
        {Array.from({ length: pages }, (_, index) => (
          <PdfPage key={index} pdf={pdf.document} number={index + 1} label={`${name}, page ${index + 1} of ${pdf.document.numPages}`} />
        ))}
      </div>
    );
  }

  if (isThumbnail) return thumbnail;
  if (password) return <PasswordPrompt key={password.attempt} password={password} />;
  return <Loader2 className="m-auto size-5 text-muted-foreground motion-safe:animate-spin" role="status" aria-label="Opening PDF" />;
}
