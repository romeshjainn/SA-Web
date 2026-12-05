"use client";

import { useState } from "react";
import { Badge, Button, Skeleton } from "@/design-system/primitives";
import { CheckIcon, EyeIcon, EyeOffIcon, RefreshIcon } from "@/design-system/icons";
import { ConfirmDialog, useToast } from "@/design-system/overlays";
import { ErrorState, OfflineBanner, SyncStatusPill } from "@/design-system/states";
import {
  localData,
  localQuota,
  pendingChanges,
  syncConflicts,
  syncDevices,
  syncSummary,
  type SyncConflict,
} from "@/design-data/settings-data";
import type { SyncViewState } from "./page";

type Resolution = "mine" | "theirs" | "both";

const resolutionLabel: Record<Resolution, string> = {
  mine: "Kept yours",
  theirs: "Kept theirs",
  both: "Kept both",
};

export function SyncView({ state }: { state: SyncViewState }) {
  const { toast } = useToast();
  const [syncing, setSyncing] = useState(false);
  const [resolved, setResolved] = useState<Record<string, Resolution>>({});
  const [clearOpen, setClearOpen] = useState(false);
  const [cleared, setCleared] = useState(false);

  if (state === "loading") {
    return (
      <div role="status" aria-label="Loading sync status" className="space-y-6">
        <Skeleton shape="block" className="h-24" />
        <Skeleton shape="block" className="h-56" />
        <Skeleton shape="block" className="h-40" />
      </div>
    );
  }
  if (state === "error") {
    return (
      <ErrorState
        title="Sync failed"
        message="We couldn’t reach the sync service. Your changes are safe on this device and will be sent when the connection works."
        retryLabel="Try sync again"
        onRetry={() => toast({ title: "Retrying sync…" })}
      />
    );
  }

  const offline = state === "offline";
  const empty = state === "empty";
  const conflicts = empty ? [] : syncConflicts;
  const open = conflicts.filter((c) => !resolved[c.id]);
  const pending = empty ? [] : pendingChanges;
  const status = offline ? "offline" : open.length > 0 ? "conflict" : pending.length > 0 ? "pending" : "online";

  return (
    <div className="space-y-12">
      {offline ? <OfflineBanner pending={pending.length} /> : null}

      <section aria-labelledby="status-heading" className="border-y border-border py-5">
        <h2 id="status-heading" className="sr-only">
          Sync status
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <SyncStatusPill status={status} pending={pending.length} />
            <p className="text-sm text-muted">
              Last synced <span className="text-text tabular-nums">{empty ? "Just now" : syncSummary.lastSynced}</span>
            </p>
          </div>
          <dl className="flex gap-8 text-sm">
            <div>
              <dt className="text-subtle">Waiting to send</dt>
              <dd className="font-display text-2xl text-text tabular-nums">{pending.length}</dd>
            </div>
            <div>
              <dt className="text-subtle">Sent today</dt>
              <dd className="font-display text-2xl text-text tabular-nums">{empty ? 0 : syncSummary.pushedToday}</dd>
            </div>
            <div>
              <dt className="text-subtle">Received</dt>
              <dd className="font-display text-2xl text-text tabular-nums">{empty ? 0 : syncSummary.pulledToday}</dd>
            </div>
          </dl>
          <Button
            variant="secondary"
            disabled={offline}
            loading={syncing}
            leadingIcon={<RefreshIcon size={18} />}
            onClick={() => {
              setSyncing(true);
              window.setTimeout(() => {
                setSyncing(false);
                toast({ title: "Sync complete", tone: "success" });
              }, 900);
            }}
          >
            Sync now
          </Button>
        </div>

        {pending.length > 0 ? (
          <details className="group mt-5">
            <summary className="flex min-h-touch cursor-pointer items-center text-sm text-muted hover:text-text">
              Show {pending.length} pending changes
            </summary>
            <ul className="mt-2 divide-y divide-border rounded-md border border-border bg-raised">
              {pending.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="min-w-0 flex-1 truncate text-text">{p.title}</span>
                  <span className="text-muted">
                    {p.action}, {p.module}
                  </span>
                  <span className="text-subtle tabular-nums">{p.at}</span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>

      <section aria-labelledby="conflicts-heading">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="conflicts-heading" className="font-display text-xl text-text">
            Conflicts
          </h2>
          {conflicts.length > 0 ? (
            <span className="text-sm text-muted tabular-nums" aria-live="polite">
              {open.length} of {conflicts.length} need a decision
            </span>
          ) : null}
        </div>
        {conflicts.length === 0 ? (
          <p className="flex items-center gap-2 rounded-lg border border-border bg-raised px-4 py-5 text-sm text-muted">
            <CheckIcon size={18} className="text-success" />
            No conflicts. Every device has the same version of every item.
          </p>
        ) : (
          <ul className="space-y-6">
            {conflicts.map((c) => (
              <ConflictCard
                key={c.id}
                conflict={c}
                resolution={resolved[c.id]}
                onResolve={(r) => {
                  setResolved((prev) => ({ ...prev, [c.id]: r }));
                  toast({ title: resolutionLabel[r], description: c.title, tone: "success" });
                }}
                onUndo={() =>
                  setResolved((prev) => {
                    const next = { ...prev };
                    delete next[c.id];
                    return next;
                  })
                }
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="devices-heading">
        <h2 id="devices-heading" className="mb-3 font-display text-xl text-text">
          Devices
        </h2>
        <ul className="divide-y divide-border border-y border-border">
          {syncDevices.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-0 flex-1 text-text">{d.name}</span>
              {d.current ? <Badge tone="accent">This device</Badge> : null}
              <span className="text-sm text-muted tabular-nums">{d.lastSeen}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="local-heading">
        <h2 id="local-heading" className="font-display text-xl text-text">
          Data on this device
        </h2>
        <p className="mt-1 mb-4 max-w-prose text-sm text-subtle">Encrypted. Clearing removes the offline copy only.</p>
        {cleared ? (
          <p role="status" className="rounded-lg border border-border bg-raised px-4 py-5 text-sm text-muted">
            Local cache cleared. Records will download again the next time you open them.
          </p>
        ) : (
          <>
            <div className="mb-4">
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="text-muted">Storage used</span>
                <span className="text-text tabular-nums">
                  {localQuota.usedMb} MB of {(localQuota.quotaMb / 1024).toFixed(0)} GB
                </span>
              </div>
              <div
                className="h-1.5 overflow-hidden rounded-pill bg-sunken"
                role="meter"
                aria-label="Storage used on this device"
                aria-valuemin={0}
                aria-valuemax={localQuota.quotaMb}
                aria-valuenow={localQuota.usedMb}
              >
                <div
                  className="h-full rounded-pill bg-accent"
                  style={{ width: `${Math.max(2, (localQuota.usedMb / localQuota.quotaMb) * 100)}%` }}
                />
              </div>
            </div>
            <ul className="divide-y divide-border border-y border-border">
              {localData.map((row) => (
                <li key={row.label} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-text">{row.label}</p>
                    <p className="text-sm text-muted">{row.detail}</p>
                  </div>
                  <span className="text-sm text-text tabular-nums">{row.size}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button variant="secondary" onClick={() => setClearOpen(true)}>
                Clear local cache
              </Button>
              {pending.length > 0 ? (
                <p className="text-sm text-warning">{pending.length} changes haven’t synced yet. Sync before clearing.</p>
              ) : null}
            </div>
          </>
        )}
      </section>

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        tone="danger"
        title="Clear data on this device?"
        body={
          pending.length > 0
            ? `${pending.length} changes made here haven’t synced and will be lost. Your synced vault is not affected.`
            : "The encrypted offline copy is removed. Your synced vault is not affected."
        }
        confirmLabel="Clear local cache"
        onConfirm={() => {
          setCleared(true);
          toast({ title: "Local cache cleared" });
        }}
      />
    </div>
  );
}

function ConflictCard({
  conflict,
  resolution,
  onResolve,
  onUndo,
}: {
  conflict: SyncConflict;
  resolution: Resolution | undefined;
  onResolve: (r: Resolution) => void;
  onUndo: () => void;
}) {
  const [reveal, setReveal] = useState(false);
  const headingId = `conflict-${conflict.id}`;
  const hasSecret = conflict.fields.some((f) => f.secret);

  return (
    <li aria-labelledby={headingId} className="rounded-lg border border-border bg-raised">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h3 id={headingId} className="truncate font-medium text-text">
            {conflict.title}
          </h3>
          <p className="text-sm text-muted">{conflict.module}</p>
        </div>
        {resolution ? (
          <div className="flex items-center gap-2">
            <Badge tone="success">{resolutionLabel[resolution]}</Badge>
            <Button size="sm" variant="ghost" onClick={onUndo}>
              Undo
            </Button>
          </div>
        ) : hasSecret ? (
          <Button
            size="sm"
            variant="ghost"
            aria-pressed={reveal}
            leadingIcon={reveal ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
            onClick={() => setReveal((r) => !r)}
          >
            {reveal ? "Hide secrets" : "Show secrets"}
          </Button>
        ) : null}
      </div>

      {resolution ? null : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 md:divide-x md:divide-border">
            {(["mine", "theirs"] as const).map((side) => (
              <div key={side} className="px-4 py-4 max-md:not-first:border-t max-md:not-first:border-border">
                <p className="mb-3 text-sm">
                  <span className="font-medium text-text">{side === "mine" ? "Yours" : "Theirs"}</span>{" "}
                  <span className="text-muted">
                    {side === "mine"
                      ? `${conflict.mineDevice}, ${conflict.mineAt}`
                      : `${conflict.theirsDevice}, ${conflict.theirsAt}`}
                  </span>
                </p>
                <dl className="space-y-2.5">
                  {conflict.fields.map((f) => {
                    const value = side === "mine" ? f.mine : f.theirs;
                    const differs = f.mine !== f.theirs;
                    return (
                      <div
                        key={f.label}
                        className={
                          "rounded-sm px-2 py-1 -mx-2 " + (differs ? "bg-warning-soft" : "")
                        }
                      >
                        <dt className="text-xs text-subtle">
                          {f.label}
                          {differs ? <span className="sr-only"> (differs)</span> : null}
                        </dt>
                        <dd
                          className={
                            "break-words text-sm " +
                            (f.secret ? "font-mono tracking-wide " : "") +
                            (value ? "text-text" : "text-subtle italic")
                          }
                        >
                          {!value ? "Empty" : f.secret && !reveal ? "••••••••••••" : value}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 border-t border-border px-4 py-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => onResolve("both")}>
              Keep both
            </Button>
            <Button variant="secondary" onClick={() => onResolve("theirs")}>
              Keep theirs
            </Button>
            <Button onClick={() => onResolve("mine")}>Keep mine</Button>
          </div>
        </>
      )}
    </li>
  );
}
