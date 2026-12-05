"use client";

import { useState, type ReactNode } from "react";
import { Button, Skeleton } from "@/design-system/primitives";
import { AlertIcon, InboxIcon, ShieldIcon } from "@/design-system/icons";
import { useToast } from "@/design-system/overlays";
import {
  ConflictNotice,
  EmptyState,
  ErrorState,
  LoadingState,
  LockedState,
  OfflineBanner,
  PartialFailureNotice,
  SessionExpiredState,
  SyncStatusPill,
} from "@/design-system/states";

type Kind = "banner" | "screen";

interface Specimen {
  id: string;
  name: string;
  when: string;
  kind: Kind;
  render: (notify: (title: string) => void) => ReactNode;
}

const SPECIMENS: Specimen[] = [
  {
    id: "offline",
    name: "Offline",
    when: "The device has no connection. Unlocked records stay readable; edits wait on this device.",
    kind: "banner",
    render: () => (
      <div className="space-y-3">
        <OfflineBanner pending={3} />
        <SyncStatusPill status="offline" />
      </div>
    ),
  },
  {
    id: "sync-failed",
    name: "Sync failed",
    when: "The sync service answered with an error or some changes were rejected.",
    kind: "banner",
    render: (notify) => (
      <div className="space-y-3">
        <PartialFailureNotice
          failed={2}
          message="2 changes didn’t sync. They’re saved on this device."
          onReview={() => notify("Opening sync details")}
        />
        <SyncStatusPill status="failed" />
      </div>
    ),
  },
  {
    id: "conflict",
    name: "Conflict",
    when: "The same item was edited on two devices before they synced.",
    kind: "banner",
    render: (notify) => (
      <div className="space-y-3">
        <ConflictNotice onReview={() => notify("Opening conflicts")} />
        <SyncStatusPill status="conflict" />
      </div>
    ),
  },
  {
    id: "integrity",
    name: "Integrity issue",
    when: "A record or backup failed its integrity check, so it may have been changed or damaged.",
    kind: "banner",
    render: (notify) => (
      <div
        role="alert"
        className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border border-danger/40 bg-raised px-4 py-3"
      >
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-pill bg-danger-soft text-danger">
          <ShieldIcon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-text">1 item couldn’t be verified</p>
          <p className="text-sm text-muted">
            It wasn’t opened. Restore it from a backup or from another device’s copy.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => notify("Opening affected item")}>
          See item
        </Button>
      </div>
    ),
  },
  {
    id: "locked",
    name: "Locked",
    when: "The vault locked after inactivity, on request, or when the app went to the background.",
    kind: "screen",
    render: (notify) => <LockedState level={3} onUnlock={() => notify("Unlock")} />,
  },
  {
    id: "session-expired",
    name: "Session expired",
    when: "The sign-in session timed out or was ended from another device.",
    kind: "screen",
    render: (notify) => <SessionExpiredState level={3} onSignIn={() => notify("Sign in again")} />,
  },
  {
    id: "empty",
    name: "Empty",
    when: "A list has nothing in it yet. Always offers one next step.",
    kind: "screen",
    render: (notify) => (
      <EmptyState
        level={3}
        icon={<InboxIcon size={20} />}
        title="No cards yet"
        description="Add a card to keep its details in one place."
        action={<Button onClick={() => notify("Add card")}>Add card</Button>}
      />
    ),
  },
  {
    id: "loading",
    name: "Loading",
    when: "Content is being decrypted or fetched. Skeletons match the shape of what’s coming.",
    kind: "screen",
    render: () => (
      <LoadingState label="Loading cards…">
        <div className="w-full space-y-3">
          <Skeleton className="w-2/3" />
          <Skeleton className="w-1/2" />
          <Skeleton shape="block" className="h-16" />
        </div>
      </LoadingState>
    ),
  },
  {
    id: "error",
    name: "Error",
    when: "Something failed and the screen can’t show its content. Says what failed and offers a retry.",
    kind: "screen",
    render: (notify) => (
      <ErrorState
        level={3}
        title="Cards didn’t load"
        message="We couldn’t read this list on this device. Your data is unchanged."
        onRetry={() => notify("Retrying…")}
      />
    ),
  },
];

const FILTERS: { value: "all" | Kind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "banner", label: "Banners" },
  { value: "screen", label: "Full screen" },
];

export function StatesGallery() {
  const { toast } = useToast();
  const [filter, setFilter] = useState<"all" | Kind>("all");
  const notify = (title: string) => toast({ title, description: "Design preview: nothing happens." });
  const shown = SPECIMENS.filter((s) => filter === "all" || s.kind === filter);

  return (
    <div>
      <div role="group" aria-label="Filter states" className="mb-6 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            size="sm"
            variant={filter === f.value ? "primary" : "secondary"}
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        Showing {shown.length} states
      </p>

      <ul className="grid grid-cols-1 gap-x-8 gap-y-10 lg:grid-cols-2">
        {shown.map((s) => (
          <li key={s.id} id={s.id} className="scroll-mt-24">
            <div className="mb-3 border-t border-border-strong pt-3">
              <h2 className="font-display text-lg text-text">{s.name}</h2>
              <p className="mt-1 text-sm text-muted">{s.when}</p>
            </div>
            <div
              className={
                "rounded-lg border border-border bg-surface p-4 " +
                (s.kind === "screen" ? "flex min-h-64 items-center justify-center" : "")
              }
            >
              <div className="w-full">{s.render(notify)}</div>
            </div>
          </li>
        ))}
      </ul>

      <p className="mt-12 flex gap-2 text-sm text-subtle">
        <AlertIcon size={16} className="mt-0.5 shrink-0" />
        Banners sit above page content and never hide it. Full-screen states replace the content area only; navigation
        stays available.
      </p>
    </div>
  );
}
