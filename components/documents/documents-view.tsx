"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Plus, SearchX } from "lucide-react";
import { toast } from "sonner";
import { ShareRequestError } from "@/lib/sharing/client";
import type { DocumentFile, Share, VaultDocument } from "@/lib/types";
import {
  allDocumentTags,
  documentExpiryStatus,
  documentTags,
  documentTypes,
  matchesDocumentQuery,
  missingParts,
  sortDocuments,
  type DocumentSort,
} from "@/lib/document-types";
import { formatDateTime, plural } from "@/lib/format";
import { useBackHandler } from "@/lib/native/back-navigation";
import { byId, isShareLive } from "@/lib/selectors";
import { useVault, useTrackAccess } from "@/lib/vault-store";
import { Accordion } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/common/confirm-delete-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { FormOverlay } from "@/components/common/form-overlay";
import { DocumentCard } from "@/components/documents/document-card";
import { ALL_TAGS, DocumentToolbar, type DocumentFilter } from "@/components/documents/document-toolbar";
import { DocumentDetailSheet } from "@/components/documents/document-detail-sheet";
import { DocumentForm } from "@/components/documents/document-form";
import { storedFileRef } from "@/components/files/attachment-ref";
import { useDownloadFiles } from "@/components/files/use-download-files";
import { ShareDocumentSheet } from "@/components/documents/share-document-sheet";
import { SelectionBar } from "@/components/documents/selection-bar";

type DocumentsViewProps = {
  initialId?: string;
  startAdding?: boolean;
};

type Panel = "detail" | "edit" | "add" | "delete" | "share" | "revoke" | null;

type ShareTarget = { ids: string[]; fromDetail: boolean; key: number; revoke?: Share };

const FORM_ID = "document-form";
const OVERLAY_EXIT_MS = 200;

function matchesFilter(doc: VaultDocument, filter: DocumentFilter) {
  if (filter === "all") return true;
  if (filter === "favorites") return Boolean(doc.favorite);
  if (filter === "attention") {
    const tone = documentExpiryStatus(doc)?.tone;
    return tone === "soon" || tone === "expired";
  }
  if (filter === "incomplete") return missingParts(doc).length > 0;
  return doc.type === filter;
}

function panelFor(initialId: string | undefined, startAdding: boolean | undefined): Panel {
  if (startAdding) return "add";
  return initialId ? "detail" : null;
}

export function DocumentsView({ initialId, startAdding }: DocumentsViewProps) {
  const { documents, shares, profile, actions } = useVault();
  const router = useRouter();
  const downloadFiles = useDownloadFiles();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<DocumentFilter>("all");
  const [sort, setSort] = useState<DocumentSort>("recent");
  const [tagFilter, setTagFilter] = useState(ALL_TAGS);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [panel, setPanel] = useState<Panel>(panelFor(initialId, startAdding));
  const [subjectId, setSubjectId] = useState<string | null>(initialId ?? null);
  const [form, setForm] = useState<{ mode: "add" | "edit"; key: number; fromList?: boolean }>({ mode: "add", key: 0 });
  const [expanded, setExpanded] = useState("");
  const deleted = useRef(false);
  const [share, setShare] = useState<ShareTarget>({ ids: [], fromDetail: false, key: 0 });
  const [link, setLink] = useState({ initialId, startAdding });

  if (link.initialId !== initialId || link.startAdding !== startAdding) {
    setLink({ initialId, startAdding });
    if (startAdding || initialId) {
      setSubjectId(initialId ?? null);
      setForm((current) => ({ mode: "add", key: current.key + 1 }));
      setPanel(panelFor(initialId, startAdding));
    }
  }

  const found = byId(documents, subjectId ?? undefined) ?? null;
  const [held, setHeld] = useState<VaultDocument | null>(found);
  if (found && found !== held) setHeld(found);
  const subject = found ?? held;
  useTrackAccess("documents", found?.id, panel === "detail");

  const reportedMissing = useRef<string | null>(null);
  useEffect(() => {
    if (!initialId || startAdding || reportedMissing.current === initialId) return;
    if (documents.some((doc) => doc.id === initialId)) return;
    reportedMissing.current = initialId;
    toast.error("Document not found", { description: "It may have been deleted." });
    router.replace("/documents", { scroll: false });
  }, [initialId, startAdding, documents, router]);

  const shareDocs = share.ids.map((id) => byId(documents, id)).filter((doc): doc is VaultDocument => Boolean(doc));
  const liveShares = shares.filter(isShareLive);
  const liveCount = (id: string) => liveShares.filter((item) => item.documentIds.includes(id)).length;

  const counts = useMemo(() => {
    const result = { all: documents.length } as Record<DocumentFilter, number>;
    for (const key of ["favorites", "attention", "incomplete"] as const) result[key] = documents.filter((doc) => matchesFilter(doc, key)).length;
    for (const type of documentTypes) result[type.id] = documents.filter((doc) => doc.type === type.id).length;
    return result;
  }, [documents]);

  const tags = useMemo(() => allDocumentTags(documents), [documents]);
  const activeTag = tagFilter !== ALL_TAGS && tags.includes(tagFilter) ? tagFilter : ALL_TAGS;

  const visible = useMemo(() => {
    const matched = documents.filter(
      (doc) =>
        matchesFilter(doc, filter) && (activeTag === ALL_TAGS || documentTags(doc).includes(activeTag)) && matchesDocumentQuery(doc, query)
    );
    return sortDocuments(matched, filter === "attention" && sort === "recent" ? "expiry" : sort);
  }, [documents, query, filter, activeTag, sort]);
  const filtered = Boolean(query.trim()) || filter !== "all" || activeTag !== ALL_TAGS;

  const visiblePicked = picked.filter((id) => visible.some((doc) => doc.id === id));

  function switchTo(next: Panel) {
    setPanel(null);
    window.setTimeout(() => setPanel(next), OVERLAY_EXIT_MS);
  }

  function changeQuery(value: string) {
    setQuery(value);
    setPicked([]);
  }

  function changeFilter(value: DocumentFilter) {
    setFilter(value);
    setPicked([]);
  }

  function changeTag(value: string) {
    setTagFilter(value);
    setPicked([]);
  }

  function resetFilters() {
    changeQuery("");
    setFilter("all");
    setTagFilter(ALL_TAGS);
  }

  function clearDeepLink() {
    if (initialId || startAdding) router.replace("/documents", { scroll: false });
  }

  function closePanel() {
    setPanel(null);
    clearDeepLink();
  }

  function setSelectMode(value: boolean) {
    setSelecting(value);
    setPicked([]);
  }

  useBackHandler(selecting, () => {
    setSelectMode(false);
    return "handled";
  });

  function open(id: string) {
    if (selecting) {
      setPicked((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
      return;
    }
    setSubjectId(id);
    setPanel("detail");
  }

  function openAdd() {
    setForm((current) => ({ mode: "add", key: current.key + 1 }));
    setPanel("add");
  }

  function openEdit() {
    setForm((current) => ({ mode: "edit", key: current.key + 1 }));
    switchTo("edit");
  }

  function editFromList(id: string) {
    setSubjectId(id);
    setForm((current) => ({ mode: "edit", key: current.key + 1, fromList: true }));
    setPanel("edit");
  }

  function download(doc: VaultDocument) {
    return downloadFiles(doc.files);
  }

  function openShare(ids: string[], fromDetail: boolean) {
    setShare((current) => ({ ids, fromDetail, key: current.key + 1 }));
    if (fromDetail) switchTo("share");
    else setPanel("share");
  }

  function closeShare() {
    if (share.fromDetail && subject && byId(documents, subject.id)) switchTo("detail");
    else setPanel(null);
  }

  function discardFiles(files: DocumentFile[]) {
    const ids = files.filter((file) => storedFileRef(file)).map((file) => file.id);
    if (ids.length === 0) return;
    void actions
      .discardAttachments(ids)
      .then((failed) => {
        if (failed > 0)
          toast.warning(`Couldn't delete ${plural(failed, "removed file")} yet`, { description: "Vault will try again the next time it syncs." });
      })
      .catch(() => undefined);
  }

  function save(doc: VaultDocument) {
    const editing = form.mode === "edit";
    const current = byId(documents, doc.id);
    const next: VaultDocument = current ? { ...doc, links: current.links, favorite: current.favorite } : doc;
    actions.save("documents", next);
    setSubjectId(doc.id);
    if (current) discardFiles(current.files.filter((file) => !next.files.some((kept) => kept.id === file.id)));
    if (editing) {
      toast.success(`${doc.title} saved`);
      if (form.fromList) closePanel();
      else switchTo("detail");
    } else {
      toast.success(`${doc.title} added`, { description: plural(doc.files.length, "file") + " attached" });
      closePanel();
    }
  }

  function toggleFavorite(doc: VaultDocument) {
    const favorite = !doc.favorite;
    actions.save("documents", { ...doc, favorite: favorite || undefined });
    toast.success(favorite ? `${doc.title} added to favorites` : `${doc.title} removed from favorites`);
  }

  function confirmDelete() {
    if (!subject) return;
    reportedMissing.current = subject.id;
    const undo = actions.remove("documents", subject.id);
    setSubjectId(null);
    setPicked((ids) => ids.filter((id) => id !== subject.id));
    deleted.current = true;
    toast.success(`${subject.title} deleted`, { action: { label: "Undo", onClick: undo } });
  }

  function confirmRevoke() {
    if (!share.revoke) return;
    actions
      .revokeShare(share.revoke.id)
      .then(() => toast("Link revoked", { description: "It no longer opens for anyone." }))
      .catch((error: unknown) =>
        toast.error("Couldn't revoke the link", {
          description: error instanceof ShareRequestError ? error.message : "Check your connection and try again.",
        })
      );
  }

  const subjectShares = subject ? liveCount(subject.id) : 0;
  const editing = form.mode === "edit";
  const formOpen = panel === "add" || panel === "edit";

  return (
    <div className="space-y-5 md:space-y-6">
      <DocumentToolbar
        query={query}
        onQueryChange={changeQuery}
        filter={filter}
        onFilterChange={changeFilter}
        counts={counts}
        sort={sort}
        onSortChange={setSort}
        tags={tags}
        tag={activeTag}
        onTagChange={changeTag}
        onAdd={openAdd}
        selecting={selecting}
        onSelectingChange={setSelectMode}
      />

      {filtered && visible.length > 0 && (
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {plural(visible.length, "result")}
          <button
            type="button"
            onClick={resetFilters}
            className="ml-2 rounded-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            Clear
          </button>
        </p>
      )}

      {documents.length === 0 ? (
        <EmptyState icon={FileText} title="No documents yet" description="Add your Aadhaar, PAN or passport to keep them one tap away.">
          <Button onClick={openAdd} className="h-11 md:h-9">
            <Plus aria-hidden />
            Add document
          </Button>
        </EmptyState>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={query.trim() ? `No results for “${query.trim()}”` : "No documents match these filters"}
          description="Try a different name, number or tag, or clear your filters."
        >
          <Button variant="outline" onClick={resetFilters} className="h-11 md:h-9">
            Clear filters
          </Button>
        </EmptyState>
      ) : (
        <Accordion
          type="single"
          collapsible
          value={selecting ? "" : expanded}
          onValueChange={setExpanded}
          className="overflow-hidden rounded-xl border bg-card shadow-card motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
        >
          {visible.map((doc) => (
            <DocumentCard
              key={doc.id}
              document={doc}
              liveShares={liveCount(doc.id)}
              selection={selecting ? (picked.includes(doc.id) ? "selected" : "unselected") : undefined}
              onSelect={() => open(doc.id)}
              onView={() => open(doc.id)}
              onDownload={() => void download(doc)}
              onShare={() => openShare([doc.id], false)}
              onEdit={() => editFromList(doc.id)}
            />
          ))}
        </Accordion>
      )}

      {selecting && (
        <SelectionBar
          count={visiblePicked.length}
          total={visible.length}
          onSelectAll={() => setPicked(visible.map((doc) => doc.id))}
          onClear={() => setPicked([])}
          onShare={() => openShare(visiblePicked, false)}
          onCancel={() => setSelectMode(false)}
        />
      )}

      <DocumentDetailSheet
        document={subject}
        open={panel === "detail"}
        onOpenChange={(isOpen) => (isOpen ? setPanel("detail") : closePanel())}
        onNavigate={closePanel}
        onToggleFavorite={() => subject && toggleFavorite(subject)}
        onEdit={openEdit}
        onShare={() => subject && openShare([subject.id], true)}
        onDownload={() => subject && void download(subject)}
        onDelete={() => switchTo("delete")}
      />

      <FormOverlay
        open={formOpen}
        onOpenChange={(isOpen) => {
          if (isOpen) return;
          if (editing && !form.fromList) switchTo("detail");
          else closePanel();
        }}
        title={editing && subject ? `Edit ${subject.title}` : "Add document"}
        description={editing ? undefined : "We'll show only the fields its type needs."}
        formId={FORM_ID}
        submitLabel={editing ? "Save changes" : "Add document"}
      >
        <DocumentForm
          key={form.key}
          id={FORM_ID}
          document={editing ? (subject ?? undefined) : undefined}
          holder={profile.name}
          tagSuggestions={tags}
          onSubmit={save}
        />
      </FormOverlay>

      <ShareDocumentSheet
        key={share.key}
        documents={shareDocs}
        open={panel === "share"}
        onOpenChange={(isOpen) => (isOpen ? setPanel("share") : closeShare())}
        onCreated={() => {
          if (!share.fromDetail) setSelectMode(false);
        }}
        onRevoke={(target) => {
          setShare((current) => ({ ...current, revoke: target }));
          switchTo("revoke");
        }}
      />

      <ConfirmDeleteDialog
        open={panel === "delete"}
        onOpenChange={(isOpen) => {
          if (isOpen) return;
          if (deleted.current) {
            deleted.current = false;
            closePanel();
          } else switchTo("detail");
        }}
        title={`Delete ${subject?.title ?? "document"}?`}
        description={
          subject
            ? `Its details and ${plural(subject.files.length, "file")}${
                subjectShares > 0
                  ? ` will be removed, and ${plural(subjectShares, "active share link")} that ${subjectShares === 1 ? "includes" : "include"} it will be revoked`
                  : " will be removed"
              }.`
            : ""
        }
        onConfirm={confirmDelete}
      />

      <ConfirmDeleteDialog
        open={panel === "revoke"}
        onOpenChange={(isOpen) => {
          if (!isOpen) switchTo("share");
        }}
        title="Revoke this link?"
        description={
          share.revoke
            ? `${share.revoke.link.url.replace("https://", "")} will stop working for anyone who has it. It was set to expire ${formatDateTime(share.revoke.link.expiresAt)}.`
            : ""
        }
        confirmLabel="Revoke"
        onConfirm={confirmRevoke}
      />
    </div>
  );
}
