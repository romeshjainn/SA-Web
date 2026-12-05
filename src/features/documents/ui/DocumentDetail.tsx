"use client";

import { useState } from "react";
import { Badge, Button, IconButton, SecretText } from "@/design-system/primitives";
import { Sheet, useToast } from "@/design-system/overlays";
import { CopyIcon, DownloadIcon, EyeIcon, EyeOffIcon, TrashIcon, UploadIcon } from "@/design-system/icons";
import { DOCUMENT_CATEGORIES, type VaultDocument } from "@/design-data/documents";
import { LinkedItems } from "@/features/notes";
import { DocumentPage } from "./DocumentPage";
import { expiryStatus, formatDate } from "./dates";

const LEADS = [180, 90, 30, 7];

export function DocumentDetail({ doc, onExport, onTrash }: { doc: VaultDocument; onExport: () => void; onTrash: () => void }) {
  const { toast } = useToast();
  const [revealed, setRevealed] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [page, setPage] = useState(1);
  const [leads, setLeads] = useState(doc.reminderLeadDays);
  const status = expiryStatus(doc.expires);
  const category = DOCUMENT_CATEGORIES.find((c) => c.id === doc.category)?.label ?? "";

  return (
    <>
      <Sheet.Close />
      <Sheet.Title>{doc.title}</Sheet.Title>
      <Sheet.Description>
        {doc.type} · {category}
      </Sheet.Description>

      {/* Preview frame: decrypted in memory only, hidden on demand and when the app loses focus. */}
      <figure className="mt-5">
        <div className="relative mx-auto max-w-64 rounded-md bg-sunken p-5">
          <DocumentPage layout={doc.layout} className={hidden ? "blur-md" : undefined} />
          {hidden ? (
            <button type="button" onClick={() => setHidden(false)} className="absolute inset-0 flex items-center justify-center rounded-md text-sm font-medium text-text">
              Preview hidden. Show preview
            </button>
          ) : null}
        </div>
        <figcaption className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
          <span className="tabular">
            Page {page} of {doc.pages} · {doc.fileKind} · {(doc.sizeKb / 1024).toFixed(1)} MB
          </span>
          <span className="flex gap-1">
            <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="ghost" size="sm" disabled={page >= doc.pages} onClick={() => setPage((p) => p + 1)}>Next</Button>
            <Button variant="ghost" size="sm" onClick={() => setHidden((h) => !h)}>{hidden ? "Show" : "Hide"}</Button>
          </span>
        </figcaption>
        <p className="mt-1 text-xs text-subtle">Hidden automatically when you switch apps. No copy is kept on this device.</p>
      </figure>

      <dl className="mt-6 divide-y divide-border border-y border-border text-sm">
        {doc.number ? (
          <div className="flex items-center justify-between gap-3 py-2">
            <dt className="text-muted">Number</dt>
            <dd className="flex min-w-0 items-center gap-1">
              <SecretText value={doc.number} revealed={revealed} visibleTail={4} label={`${doc.type} number`} className="text-text" />
              <IconButton label={`Show ${doc.type} number`} aria-pressed={revealed} icon={revealed ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />} onClick={() => setRevealed((r) => !r)} />
              <IconButton label={`Copy ${doc.type} number`} icon={<CopyIcon size={16} />} onClick={() => toast({ title: "Copied", description: "Clears from the clipboard in 30 seconds.", tone: "success" })} />
            </dd>
          </div>
        ) : null}
        <Row label="Holder" value={doc.holder} />
        {doc.issuer ? <Row label="Issued by" value={doc.issuer} /> : null}
        {doc.issued ? <Row label="Issued" value={formatDate(doc.issued)} /> : null}
        <div className="flex items-center justify-between gap-3 py-3">
          <dt className="text-muted">Expires</dt>
          <dd className="flex items-center gap-2 tabular text-text">
            {doc.expires ? formatDate(doc.expires) : "No expiry"}
            {status ? <Badge tone={status.tone}>{status.label}</Badge> : null}
          </dd>
        </div>
        {doc.tags.length ? <Row label="Tags" value={doc.tags.join(", ")} /> : null}
      </dl>

      {doc.expires ? (
        <fieldset className="mt-6">
          <legend className="text-sm font-medium text-muted">Renewal reminders</legend>
          <p className="mt-1 text-xs text-subtle">We'll remind you before it expires on {formatDate(doc.expires)}.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {LEADS.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={leads.includes(d)}
                onClick={() => setLeads((l) => (l.includes(d) ? l.filter((x) => x !== d) : [...l, d]))}
                className="h-touch rounded-pill border border-border px-3.5 text-sm text-muted aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent"
              >
                {d} days before
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}

      {doc.notes ? (
        <section className="mt-6">
          <h3 className="text-sm font-medium text-muted">Notes</h3>
          <p className="mt-1 text-sm text-text">{doc.notes}</p>
        </section>
      ) : null}

      <section className="mt-6" aria-labelledby="doc-versions">
        <div className="flex items-center justify-between">
          <h3 id="doc-versions" className="text-sm font-medium text-muted">Versions</h3>
          <Button variant="ghost" size="sm" leadingIcon={<UploadIcon size={16} />} onClick={() => toast({ title: "Replace file", description: "Design preview only.", tone: "neutral" })}>
            Upload new version
          </Button>
        </div>
        <ol className="mt-2 divide-y divide-border border-y border-border">
          {doc.versions.map((v, i) => (
            <li key={v.id} className="flex min-h-14 items-center justify-between gap-3 py-2 text-sm">
              <span className="min-w-0">
                <span className="block text-text">
                  {v.label} {i === 0 ? <Badge tone="accent" className="ml-1">Current</Badge> : null}
                </span>
                <span className="block truncate text-xs text-muted">{v.note}</span>
              </span>
              <span className="shrink-0 text-xs tabular text-muted">
                {formatDate(v.date)} · {(v.sizeKb / 1024).toFixed(1)} MB
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-6">
        <LinkedItems initial={doc.linked} excludeId={doc.id} picker="inline" />
      </div>

      <Sheet.Footer className="flex-wrap">
        <Button variant="ghost" leadingIcon={<TrashIcon size={16} />} onClick={onTrash} className="mr-auto text-danger">
          Move to trash
        </Button>
        <Button variant="secondary" leadingIcon={<DownloadIcon size={16} />} onClick={onExport}>
          Export…
        </Button>
      </Sheet.Footer>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right text-text">{value}</dd>
    </div>
  );
}
