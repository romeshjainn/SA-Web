"use client";

import { useState, type ReactNode } from "react";
import {
  Avatar,
  Badge,
  Button,
  Field,
  Input,
  RadioGroup,
  Select,
  Skeleton,
  Tab,
  TabPanel,
  TabsList,
  TabsRoot,
  type BadgeTone,
} from "@/design-system/primitives";
import { ClockIcon, LinkIcon, LockIcon, PlusIcon, ShieldIcon, UserIcon } from "@/design-system/icons";
import { ConfirmDialog, Dialog, useToast } from "@/design-system/overlays";
import { EmptyState, ErrorState } from "@/design-system/states";
import {
  sharedItems as seedShares,
  trustedContacts as seedContacts,
  waitPeriodOptions,
  type ContactStatus,
  type SharedItem,
  type TrustedContact,
} from "@/design-data/settings-data";

const contactBadge: Record<ContactStatus, { tone: BadgeTone; label: string }> = {
  active: { tone: "success", label: "Can request access" },
  invited: { tone: "neutral", label: "Invite sent" },
  waiting: { tone: "warning", label: "Requested access" },
  granted: { tone: "danger", label: "Has access" },
};

function SectionHeading({ id, title, description, action }: { id: string; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="font-display text-xl text-text">{title}</h2>
        <p className="mt-1 max-w-prose text-sm text-subtle">{description}</p>
      </div>
      {action}
    </div>
  );
}

function LoadingRows({ count }: { count: number }) {
  return (
    <div role="status" aria-label="Loading" className="divide-y divide-border rounded-lg border border-border bg-raised">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-4 py-4">
          <Skeleton shape="circle" className="size-10" />
          <div className="flex-1 space-y-2">
            <Skeleton className="w-1/3" />
            <Skeleton className="w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SharingView({ state }: { state: "ready" | "empty" | "loading" | "error" }) {
  const { toast } = useToast();
  const [contacts, setContacts] = useState<TrustedContact[]>(state === "empty" ? [] : seedContacts);
  const [shares, setShares] = useState<SharedItem[]>(state === "empty" ? [] : seedShares);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [wait, setWait] = useState("7");
  const [revokeContact, setRevokeContact] = useState<TrustedContact | null>(null);
  const [denyContact, setDenyContact] = useState<TrustedContact | null>(null);
  const [revokeShare, setRevokeShare] = useState<SharedItem | null>(null);

  if (state === "loading") {
    return (
      <div className="space-y-10">
        <LoadingRows count={3} />
        <LoadingRows count={4} />
      </div>
    );
  }
  if (state === "error") {
    return (
      <ErrorState
        title="Sharing settings didn’t load"
        message="Your vault is fine. The list of contacts and links couldn’t be read from this device. Try again."
        onRetry={() => toast({ title: "Retrying…" })}
      />
    );
  }

  const active = shares.filter((s) => s.status === "active");
  const ended = shares.filter((s) => s.status !== "active");

  return (
    <div className="space-y-12">
      <section aria-labelledby="emergency-heading">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 id="emergency-heading" className="font-display text-xl text-text">
              Emergency access
            </h2>
            <p className="mt-1 max-w-prose text-sm text-subtle">Read-only access if you don&rsquo;t answer their request in time.</p>
          </div>
          <Button leadingIcon={<PlusIcon size={18} />} onClick={() => setInviteOpen(true)}>
            Invite contact
          </Button>
        </div>

        {contacts.length === 0 ? (
          <EmptyState
            icon={<ShieldIcon size={20} />}
            title="No trusted contacts yet"
            description="Pick one or two people you trust."
            action={<Button onClick={() => setInviteOpen(true)}>Invite contact</Button>}
          />
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border bg-raised">
            {contacts.map((c) => {
              const badge = contactBadge[c.status];
              return (
                <li key={c.id} className="px-4 py-4">
                  <div className="flex flex-wrap items-start gap-3">
                    <Avatar name={c.name} decorative />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-text">{c.name}</p>
                        <Badge tone={badge.tone}>{badge.label}</Badge>
                      </div>
                      <p className="truncate text-sm text-muted">
                        {c.relation}, {c.email}
                      </p>
                      <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                        <div className="flex gap-2">
                          <dt className="text-subtle">Waiting period</dt>
                          <dd className="text-text tabular-nums">
                            {c.waitDays} {c.waitDays === 1 ? "day" : "days"}
                          </dd>
                        </div>
                        <div className="flex gap-2">
                          <dt className="text-subtle">Can see</dt>
                          <dd className="text-text">{c.scope}</dd>
                        </div>
                      </dl>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setRevokeContact(c)}>
                      Remove
                    </Button>
                  </div>

                  {c.status === "waiting" && c.requestEndsOn ? (
                    <div
                      role="status"
                      className="mt-4 flex flex-wrap items-center gap-3 rounded-md border border-warning/40 bg-warning-soft px-4 py-3"
                    >
                      <ClockIcon size={18} className="shrink-0 text-warning" />
                      <p className="min-w-0 flex-1 text-sm text-text">
                        {c.name.split(" ")[0]} asked for access. It opens on{" "}
                        <span className="font-medium">{c.requestEndsOn}</span> unless you deny it.
                      </p>
                      <div className="flex gap-2">
                        <Button size="sm" variant="secondary" onClick={() => toast({ title: "Access approved now", tone: "warning" })}>
                          Approve now
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDenyContact(c)}>
                          Deny
                        </Button>
                      </div>
                    </div>
                  ) : null}
                  {c.status === "invited" ? (
                    <div className="mt-3 flex flex-wrap gap-2 sm:pl-13">
                      <Button size="sm" variant="ghost" onClick={() => toast({ title: "Invite sent again" })}>
                        Resend invite
                      </Button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-sm text-subtle">They never get your master password or recovery key.</p>
      </section>

      <section aria-labelledby="shared-heading">
        <SectionHeading
          id="shared-heading"
          title="Shared items"
          description="Read-only links that expire on their own."
        />
        {shares.length === 0 ? (
          <EmptyState
            icon={<LinkIcon size={20} />}
            title="Nothing shared"
            description="Open any item and choose Share."
            action={<Button href="/">Go to vault</Button>}
          />
        ) : (
          <TabsRoot defaultValue="active">
            <TabsList aria-label="Shared items">
              <Tab value="active">Active ({active.length})</Tab>
              <Tab value="ended">Ended ({ended.length})</Tab>
            </TabsList>
            <TabPanel value="active" className="mt-4">
              {active.length === 0 ? (
                <p className="rounded-lg border border-border bg-raised px-4 py-6 text-sm text-muted">No active links.</p>
              ) : (
                <ShareList items={active} onRevoke={setRevokeShare} />
              )}
            </TabPanel>
            <TabPanel value="ended" className="mt-4">
              <ShareList items={ended} />
            </TabPanel>
          </TabsRoot>
        )}
      </section>

      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <Dialog.Content size="md">
          <Dialog.Title>Invite a trusted contact</Dialog.Title>
          <Dialog.Description>They get an email invite. Nothing is shared until they request access and the waiting period passes.</Dialog.Description>
          <form
            className="mt-5 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const name = String(data.get("name") || "New Contact");
              setContacts((prev) => [
                ...prev,
                {
                  id: `tc${prev.length + 10}`,
                  name,
                  email: String(data.get("email") || "contact@example.com"),
                  relation: String(data.get("relation") || "Friend"),
                  status: "invited",
                  waitDays: Number(wait),
                  scope: String(data.get("scope")),
                  addedOn: "26 Nov 2026",
                },
              ]);
              setInviteOpen(false);
              toast({ title: "Invite sent", description: `${name} will get an email.`, tone: "success" });
            }}
          >
            <Field required>
              <Field.Label>Name</Field.Label>
              <Input name="name" autoComplete="off" placeholder="Asha Example" />
            </Field>
            <Field required>
              <Field.Label>Email</Field.Label>
              <Input name="email" type="email" autoComplete="off" placeholder="name@example.com" />
            </Field>
            <Field>
              <Field.Label>Relationship</Field.Label>
              <Input name="relation" autoComplete="off" placeholder="Spouse, sibling, lawyer" />
            </Field>
            <Field>
              <Field.Label>What they can see</Field.Label>
              <Select name="scope" defaultValue="Everything except passwords">
                <option>Everything except passwords</option>
                <option>Insurance, banking, documents</option>
                <option>Documents only</option>
                <option>Everything</option>
              </Select>
            </Field>
            <RadioGroup
              legend="Waiting period"
              name="wait"
              value={wait}
              onValueChange={setWait}
              options={waitPeriodOptions.map((o) => ({ ...o }))}
            />
            <p className="flex gap-2 text-sm text-muted">
              <LockIcon size={16} className="mt-0.5 shrink-0" />
              You’ll be notified the moment they request access, and can deny it at any time before it opens.
            </p>
            <Dialog.Footer>
              <Dialog.Close>Cancel</Dialog.Close>
              <Button type="submit" leadingIcon={<UserIcon size={18} />}>
                Send invite
              </Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog>

      <ConfirmDialog
        open={revokeContact !== null}
        onOpenChange={(o) => !o && setRevokeContact(null)}
        tone="danger"
        title={`Remove ${revokeContact?.name ?? "contact"}?`}
        body="They lose emergency access right away, including any request in progress. You can invite them again later."
        confirmLabel="Remove contact"
        onConfirm={() => {
          setContacts((prev) => prev.filter((c) => c.id !== revokeContact?.id));
          toast({ title: "Contact removed" });
        }}
      />
      <ConfirmDialog
        open={denyContact !== null}
        onOpenChange={(o) => !o && setDenyContact(null)}
        tone="danger"
        title="Deny this access request?"
        body="The request is cancelled and nothing is shared. The contact stays on your list and can ask again."
        confirmLabel="Deny request"
        onConfirm={() => {
          setContacts((prev) => prev.map((c) => (c.id === denyContact?.id ? { ...c, status: "active", requestEndsOn: undefined } : c)));
          toast({ title: "Request denied", tone: "success" });
        }}
      />
      <ConfirmDialog
        open={revokeShare !== null}
        onOpenChange={(o) => !o && setRevokeShare(null)}
        tone="danger"
        title="Revoke this link?"
        body="Anyone opening it will see that it’s no longer available. This can’t be undone; create a new link if needed."
        confirmLabel="Revoke link"
        onConfirm={() => {
          setShares((prev) => prev.map((s) => (s.id === revokeShare?.id ? { ...s, status: "revoked", expires: "Revoked just now" } : s)));
          toast({ title: "Link revoked" });
        }}
      />
    </div>
  );
}

function ShareList({ items, onRevoke }: { items: SharedItem[]; onRevoke?: (s: SharedItem) => void }) {
  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-raised">
      {items.map((s) => (
        <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
          <div className="min-w-0 flex-1 basis-60">
            <p className="truncate font-medium text-text">{s.title}</p>
            <p className="truncate text-sm text-muted">
              {s.kind}: {s.fields}
            </p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="text-muted tabular-nums" title="Views used">
              {s.views}/{s.viewLimit} views
            </span>
            {s.passphrase ? <Badge tone="neutral">Passphrase</Badge> : null}
            {s.status === "active" ? (
              <Badge tone="accent">Expires {s.expires}</Badge>
            ) : (
              <Badge tone={s.status === "revoked" ? "danger" : "neutral"}>{s.expires}</Badge>
            )}
          </div>
          {onRevoke ? (
            <div className="flex gap-1">
              <Button size="sm" variant="ghost">
                New link
              </Button>
              <Button size="sm" variant="ghost" onClick={() => onRevoke(s)}>
                Revoke
              </Button>
            </div>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
