"use client";

import { useState, type ReactNode } from "react";
import type { QuickAction } from "@/core/module-registry";
import { CopyIcon, MoreHorizontalIcon } from "@/design-system/icons";
import {
  CommandPalette,
  ConfirmDialog,
  Dialog,
  DropdownMenu,
  Sheet,
  Tooltip,
  useToast,
} from "@/design-system/overlays";
import { Button, Field, IconButton, Input } from "@/design-system/primitives";
import {
  ConflictNotice,
  EmptyState,
  ErrorState,
  LoadingState,
  LockedState,
  OfflineBanner,
  PartialFailureNotice,
  SaveIndicator,
  SessionExpiredState,
  SuccessState,
  SyncStatusPill,
  UnauthorizedState,
  ValidationSummary,
} from "@/design-system/states";
import { InstallPrompt } from "@/pwa";
import { Group, Section, Specimen } from "./layout-parts";

const PALETTE_ACTIONS: QuickAction[] = [
  { id: "demo.add-password", label: "Add a password", keywords: ["new", "credential"], shortcut: "mod+shift+p" },
  { id: "demo.add-card", label: "Add a card", keywords: ["payment"] },
  { id: "demo.lock", label: "Lock vault", keywords: ["sign out"] },
];
const PALETTE_ROUTES = [
  { path: "/", label: "Home" },
  { path: "/design", label: "Design system" },
];

const TONES = ["neutral", "success", "warning", "danger"] as const;
const TOAST_COPY: Record<(typeof TONES)[number], { title: string; description: string }> = {
  neutral: { title: "Moved to archive", description: "You can restore it from Archive." },
  success: { title: "Copied", description: "Clears from the clipboard in 30 seconds." },
  warning: { title: "Passport expires soon", description: "42 days left." },
  danger: { title: "Couldn't save", description: "Check your connection and try again." },
};

export function OverlaysSection() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const actions = PALETTE_ACTIONS.map((a) => ({
    ...a,
    run: () => {
      toast({ title: a.label, description: "Demo action ran.", tone: "neutral" });
    },
  }));

  return (
    <Section id="overlays" title="Overlays" intro="Native dialogs: focus is contained and returns to the trigger; Esc closes. Sheets rise from the bottom on phones and slide from the right on larger screens.">
      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        <Specimen label="Dialog">
          <Button variant="secondary" aria-haspopup="dialog" onClick={() => setDialogOpen(true)}>
            Rename record
          </Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <Dialog.Content size="sm">
              <Dialog.Close />
              <Dialog.Title>Rename record</Dialog.Title>
              <Dialog.Description>Only the title changes; the contents stay encrypted.</Dialog.Description>
              <form
                className="mt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setDialogOpen(false);
                }}
              >
                <Field>
                  <Field.Label>Title</Field.Label>
                  <Input name="title" defaultValue="Netbanking" autoComplete="off" />
                </Field>
                <Dialog.Footer>
                  <Dialog.Close>Cancel</Dialog.Close>
                  <Button type="submit">Save</Button>
                </Dialog.Footer>
              </form>
            </Dialog.Content>
          </Dialog>
        </Specimen>

        <Specimen label="Sheet">
          <Button variant="secondary" aria-haspopup="dialog" onClick={() => setSheetOpen(true)}>
            Show details
          </Button>
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <Sheet.Content>
              <Sheet.Title>Netbanking</Sheet.Title>
              <Sheet.Description>Synthetic Bank · updated 2 days ago</Sheet.Description>
              <dl className="mt-6 divide-y divide-border border-y border-border text-sm">
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted">Username</dt>
                  <dd className="font-mono">asha.rao</dd>
                </div>
                <div className="flex justify-between gap-4 py-3">
                  <dt className="text-muted">Password</dt>
                  <dd className="font-mono">••••••••</dd>
                </div>
              </dl>
              <Sheet.Footer>
                <Sheet.Close>Done</Sheet.Close>
              </Sheet.Footer>
            </Sheet.Content>
          </Sheet>
        </Specimen>

        <Specimen label="ConfirmDialog · danger">
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>
            Delete record
          </Button>
          <ConfirmDialog
            open={confirmOpen}
            onOpenChange={setConfirmOpen}
            tone="danger"
            title="Delete this record?"
            body="It moves to Trash for 30 days, then it's gone for good."
            confirmLabel="Delete"
            onConfirm={() => new Promise<void>((resolve) => setTimeout(resolve, 600))}
          />
        </Specimen>

        <Specimen label="DropdownMenu">
          <DropdownMenu>
            <DropdownMenu.Trigger aria-label="Record actions" tone="secondary">
              <MoreHorizontalIcon />
            </DropdownMenu.Trigger>
            <DropdownMenu.Content align="start">
              <DropdownMenu.Item onSelect={() => setDialogOpen(true)}>Rename</DropdownMenu.Item>
              <DropdownMenu.Item disabled>Share</DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item tone="danger" onSelect={() => setConfirmOpen(true)}>
                Delete
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu>
        </Specimen>

        <Specimen label="Tooltip · hover or focus">
          <Tooltip content="Copies for 30 seconds">
            <IconButton label="Copy password" icon={<CopyIcon />} variant="secondary" />
          </Tooltip>
        </Specimen>

        <Specimen label="Command palette">
          <Button variant="secondary" aria-haspopup="dialog" onClick={() => setPaletteOpen(true)}>
            Open palette
          </Button>
          <CommandPalette
            open={paletteOpen}
            onOpenChange={setPaletteOpen}
            actions={actions}
            routes={PALETTE_ROUTES}
            onNavigate={(href) => toast({ title: "Navigate", description: `Would open ${href}`, tone: "neutral" })}
          />
        </Specimen>
      </div>

      <Group title="Toasts" note="Danger is announced assertively; the rest politely. Never put secrets in a toast.">
        <div className="flex flex-wrap gap-3">
          {TONES.map((tone) => (
            <Button key={tone} variant="secondary" size="sm" onClick={() => toast({ ...TOAST_COPY[tone], tone })}>
              {tone[0]?.toUpperCase()}
              {tone.slice(1)} toast
            </Button>
          ))}
        </div>
      </Group>
    </Section>
  );
}

const noop = () => {};

export function StatesSection() {
  return (
    <Section id="states" title="States" intro="One consistent rendering for every UI status. Copy is plain and reassuring, with one action at most.">
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <StateCard label="loading">
          <LoadingState label="Loading your records…" />
        </StateCard>
        <StateCard label="empty">
          <EmptyState title="No passwords yet" description="Add one and it's encrypted before it's saved." action={<Button size="sm">Add a password</Button>} level={3} />
        </StateCard>
        <StateCard label="error">
          <ErrorState onRetry={noop} level={3} />
        </StateCard>
        <StateCard label="sync failed">
          <ErrorState title="Couldn't sync" message="Your changes are safe on this device." onRetry={noop} level={3} />
        </StateCard>
        <StateCard label="success">
          <SuccessState title="Vault created" description="Keep your recovery code somewhere safe." action={<Button size="sm">Continue</Button>} level={3} />
        </StateCard>
        <StateCard label="locked">
          <LockedState onUnlock={noop} level={3} />
        </StateCard>
        <StateCard label="unauthorized">
          <UnauthorizedState level={3} />
        </StateCard>
        <StateCard label="session expired">
          <SessionExpiredState onSignIn={noop} level={3} />
        </StateCard>
      </div>

      <Group title="Inline status">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <SaveIndicator status="saving" />
            <SaveIndicator status="saved" />
            <SaveIndicator status="failed" />
          </div>
          <div className="flex flex-wrap gap-2">
            <SyncStatusPill status="online" />
            <SyncStatusPill status="offline" pending={2} />
            <SyncStatusPill status="pending" pending={3} />
            <SyncStatusPill status="failed" />
            <SyncStatusPill status="conflict" />
            <SyncStatusPill status="partial" />
          </div>
        </div>
      </Group>

      <Group title="Notices">
        <div className="flex flex-col gap-4">
          <OfflineBanner pending={2} />
          <PartialFailureNotice failed={3} onReview={noop} />
          <ConflictNotice onReview={noop} />
        </div>
      </Group>

      <Group title="Validation summary" note="Links move focus to each field.">
        <form className="flex max-w-md flex-col gap-4" onSubmit={(e) => e.preventDefault()} noValidate>
          <ValidationSummary
            issues={[
              { path: "name", message: "Enter a name." },
              { path: "expiry", message: "Use MM/YY." },
            ]}
            getFieldId={(path) => `vs-${path}`}
            focusOnShow={false}
          />
          <Field invalid id="vs-name">
            <Field.Label>Name on card</Field.Label>
            <Input name="name" autoComplete="off" />
            <Field.Error>Enter a name.</Field.Error>
          </Field>
          <Field invalid id="vs-expiry">
            <Field.Label>Expiry</Field.Label>
            <Input name="expiry" inputMode="numeric" autoComplete="off" />
            <Field.Error>Use MM/YY.</Field.Error>
          </Field>
        </form>
      </Group>
    </Section>
  );
}

function StateCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure className="flex min-w-0 flex-col gap-2">
      <div className="rounded-lg border border-border bg-raised p-4">{children}</div>
      <figcaption className="font-mono text-xs text-subtle">{label}</figcaption>
    </figure>
  );
}

export function PwaSection() {
  return (
    <Section id="pwa" title="Install" intro="Shown only when the browser offers installation (or on iOS Safari, as Add to Home Screen guidance), and never again once dismissed.">
      <InstallPrompt className="max-w-md" />
      <p className="text-sm text-muted">If nothing appears above, this browser has no install prompt to offer right now.</p>
    </Section>
  );
}
