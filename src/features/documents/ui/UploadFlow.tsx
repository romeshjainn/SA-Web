"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Field, FieldError, FieldHint, FieldLabel, Input, Select } from "@/design-system/primitives";
import { Sheet, useToast } from "@/design-system/overlays";
import { AlertIcon, CheckIcon, LockIcon, ScanIcon, UploadIcon } from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";
import { ACCEPTED_TYPES, DOCUMENT_CATEGORIES, UPLOAD_LIMIT_MB, sampleUploadFiles } from "@/design-data/documents";

type Phase = "encrypting" | "uploading" | "done" | "too-large" | "unsupported";
interface QueuedFile {
  name: string;
  sizeMb: number;
  phase: Phase;
  progress: number;
}

const PHASE_LABEL: Record<Phase, string> = {
  encrypting: "Encrypting on this device…",
  uploading: "Uploading encrypted file…",
  done: "Encrypted and stored",
  "too-large": `Too large. The limit is ${UPLOAD_LIMIT_MB} MB per file.`,
  unsupported: `This file type isn't supported. Add ${ACCEPTED_TYPES.join(", ")}.`,
};

/** Upload: drop zone → per-file encrypt/upload progress (with errors) → details → saved. Simulated only. */
export function UploadFlow({ onDone }: { onDone: () => void }) {
  const { toast } = useToast();
  const [step, setStep] = useState<"files" | "details">("files");
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<QueuedFile[]>([]);
  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState(false);

  const addSamples = () =>
    setFiles(
      sampleUploadFiles.map((f) => ({
        name: f.name,
        sizeMb: f.sizeMb,
        phase: f.outcome === "ok" ? "encrypting" : f.outcome,
        progress: 0,
      })),
    );

  // Simulated progress: encrypting 0→100, then uploading 0→100, then done.
  const active = files.some((f) => f.phase === "encrypting" || f.phase === "uploading");
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => {
      setFiles((cur) =>
        cur.map((f) => {
          if (f.phase !== "encrypting" && f.phase !== "uploading") return f;
          const next = f.progress + 20;
          if (next < 100) return { ...f, progress: next };
          return f.phase === "encrypting" ? { ...f, phase: "uploading", progress: 0 } : { ...f, phase: "done", progress: 100 };
        }),
      );
    }, 350);
    return () => clearInterval(t);
  }, [active]);

  const ready = files.some((f) => f.phase === "done") && !active;

  if (step === "details") {
    return (
      <>
        <Sheet.Title>Document details</Sheet.Title>
        <Sheet.Description>Only the fields you fill in are saved. All of it is encrypted.</Sheet.Description>
        <form
          className="mt-6 flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim() === "") {
              setTitleError(true);
              return;
            }
            toast({ title: "Document saved", description: "Encrypted and added to Identity.", tone: "success" });
            onDone();
          }}
        >
          <Field invalid={titleError} required>
            <FieldLabel>Title</FieldLabel>
            <Input value={title} onChange={(e) => { setTitle(e.target.value); setTitleError(false); }} placeholder="Voter ID" />
            {titleError ? <FieldError>Add a title so you can find this document.</FieldError> : null}
          </Field>
          <Field>
            <FieldLabel>Type</FieldLabel>
            <Select defaultValue="identity">
              {DOCUMENT_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
              <option value="custom">Custom type…</option>
            </Select>
          </Field>
          <Field>
            <FieldLabel>Document number</FieldLabel>
            <Input className="font-mono" autoComplete="off" spellCheck={false} placeholder="ABC0000000" />
            <FieldHint>Masked everywhere until you choose to show it.</FieldHint>
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field>
              <FieldLabel>Issued</FieldLabel>
              <Input type="date" />
            </Field>
            <Field>
              <FieldLabel>Expires</FieldLabel>
              <Input type="date" />
              <FieldHint>We'll remind you 90, 30 and 7 days before.</FieldHint>
            </Field>
          </div>
          <Field>
            <FieldLabel>Issued by</FieldLabel>
            <Input placeholder="Example Election Office" />
          </Field>
          <Sheet.Footer>
            <Button variant="ghost" type="button" onClick={() => setStep("files")}>Back</Button>
            <Button type="submit">Save document</Button>
          </Sheet.Footer>
        </form>
      </>
    );
  }

  return (
    <>
      <Sheet.Close />
      <Sheet.Title>Add document</Sheet.Title>
      <Sheet.Description>Files are encrypted on this device before they're uploaded.</Sheet.Description>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); addSamples(); }}
        className={cx(
          "mt-6 flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-10 text-center transition-colors duration-[var(--pv-dur-fast)]",
          dragging ? "border-accent bg-accent-soft" : "border-border-strong bg-sunken",
        )}
      >
        <UploadIcon size={28} className="text-muted" />
        <p className="text-base text-text">{dragging ? "Drop to encrypt and add" : "Drop files here"}</p>
        <p className="text-xs text-muted">
          {ACCEPTED_TYPES.join(", ")} · up to {UPLOAD_LIMIT_MB} MB each · several pages are fine
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={addSamples}>Choose files</Button>
          <Button variant="ghost" leadingIcon={<ScanIcon size={18} />} onClick={addSamples}>Scan with camera</Button>
        </div>
      </div>

      {files.length > 0 ? (
        <ul className="mt-6 flex flex-col gap-3" aria-live="polite">
          {files.map((f) => {
            const bad = f.phase === "too-large" || f.phase === "unsupported";
            const pct = f.phase === "done" ? 100 : f.progress;
            return (
              <li key={f.name} className={cx("rounded-md border p-3", bad ? "border-danger/40 bg-danger-soft" : "border-border")}>
                <div className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate font-mono text-sm text-text">{f.name}</span>
                  <span className="shrink-0 text-xs tabular text-muted">{f.sizeMb.toFixed(1)} MB</span>
                </div>
                <p className={cx("mt-1 flex items-center gap-1.5 text-xs", bad ? "text-danger" : "text-muted")}>
                  {bad ? <AlertIcon size={14} /> : f.phase === "done" ? <CheckIcon size={14} className="text-success" /> : <LockIcon size={14} />}
                  {PHASE_LABEL[f.phase]}
                </p>
                {!bad ? (
                  <div
                    role="progressbar"
                    aria-label={`${f.name} ${f.phase}`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={pct}
                    className="mt-2 h-1 overflow-hidden rounded-pill bg-sunken"
                  >
                    <div
                      className={cx("h-full rounded-pill transition-[width] duration-[var(--pv-dur-base)]", f.phase === "done" ? "bg-success" : "bg-accent")}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                ) : (
                  <Button variant="ghost" size="sm" className="mt-1" onClick={() => setFiles((c) => c.filter((x) => x.name !== f.name))}>
                    Remove
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      ) : null}

      {files.length > 0 ? (
        <Sheet.Footer>
          {active ? <Badge tone="accent">Working…</Badge> : null}
          <Button disabled={!ready} onClick={() => setStep("details")}>Continue</Button>
        </Sheet.Footer>
      ) : null}
    </>
  );
}
