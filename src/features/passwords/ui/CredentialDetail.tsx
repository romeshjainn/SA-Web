"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Badge, Button, IconButton, Monogram, PasswordInput, SecretText, FieldRoot, FieldLabel } from "@/design-system/primitives";
import {
  ArchiveIcon,
  ChevronDownIcon,
  CopyIcon,
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  MoreHorizontalIcon,
  StarFilledIcon,
  StarIcon,
} from "@/design-system/icons";
import { ConfirmDialog, Dialog, DropdownMenu, useToast } from "@/design-system/overlays";
import { cx } from "@/design-system/utils/cx";
import { CREDENTIAL_TYPE_LABEL, serviceGroups, type Credential } from "@/design-data/passwords";
import { StrengthMeter, formatDate, relativeAge } from "./parts";

const AUTO_HIDE_S = 30;

function Row({ label, children, actions }: { label: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-3 py-2">
      <dl className="min-w-0 flex-1">
        <dt className="text-xs text-subtle">{label}</dt>
        <dd className="mt-0.5 min-w-0 text-base break-words text-text">{children}</dd>
      </dl>
      {actions ? <div className="flex shrink-0">{actions}</div> : null}
    </div>
  );
}

/** A masked secret with reveal (auto-hides after 30 s) and copy. */
function SecretRow({
  label,
  value,
  needsReauth,
  onNeedReauth,
  unlocked,
  footer,
}: {
  label: string;
  value: string;
  needsReauth: boolean;
  onNeedReauth: () => void;
  unlocked: boolean;
  footer?: ReactNode;
}) {
  const { toast } = useToast();
  const [revealed, setRevealed] = useState(false);
  const [left, setLeft] = useState(AUTO_HIDE_S);

  useEffect(() => {
    if (!revealed) return;
    setLeft(AUTO_HIDE_S);
    const t = setInterval(() => setLeft((s) => (s <= 1 ? 0 : s - 1)), 1000);
    return () => clearInterval(t);
  }, [revealed]);
  useEffect(() => {
    if (revealed && left === 0) setRevealed(false);
  }, [left, revealed]);

  function toggle() {
    if (!revealed && needsReauth && !unlocked) return onNeedReauth();
    setRevealed((r) => !r);
  }

  return (
    <div className="py-2">
      <Row
        label={label}
        actions={
          <>
            <IconButton
              label={`Show ${label.toLowerCase()}`}
              aria-pressed={revealed}
              icon={revealed ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
              onClick={toggle}
            />
            <IconButton
              label={`Copy ${label.toLowerCase()}`}
              icon={<CopyIcon size={18} />}
              onClick={() =>
                toast({
                  title: `${label} copied`,
                  description: "Clipboard clears in 30 seconds.",
                  tone: "success",
                })
              }
            />
          </>
        }
      >
        <SecretText value={value} revealed={revealed} label={label} className="text-base" />
      </Row>
      {revealed ? (
        <p className="-mt-1 text-xs text-muted" aria-live="polite">
          Hides again in <span className="tabular">{left}</span> s
        </p>
      ) : null}
      {footer}
    </div>
  );
}

export interface CredentialDetailProps {
  item: Credential;
  onEdit: () => void;
  onClose?: () => void;
}

/** Credential detail: Find → Reveal → Use. Used in the desktop side panel and the mobile sheet. */
export function CredentialDetail({ item, onEdit }: CredentialDetailProps) {
  const { toast } = useToast();
  const [favorite, setFavorite] = useState(item.favorite);
  const [reauthOpen, setReauthOpen] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyRevealed, setHistoryRevealed] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"delete" | "archive" | null>(null);
  const [moveOpen, setMoveOpen] = useState(false);
  const group = serviceGroups.find((g) => g.id === item.groupId);
  const secretLabel = item.type === "pin" ? "PIN" : item.type === "api-key" ? "Key" : "Password";

  useEffect(() => {
    setFavorite(item.favorite);
    setUnlocked(false);
    setHistoryOpen(false);
  }, [item]);

  const copyBtn = (label: string) => (
    <IconButton
      label={`Copy ${label.toLowerCase()}`}
      icon={<CopyIcon size={18} />}
      onClick={() => toast({ title: `${label} copied`, tone: "success" })}
    />
  );

  return (
    <article aria-labelledby={`cred-${item.id}`} className="flex flex-col">
      <header className="flex items-center gap-4">
        <Monogram name={group?.name ?? item.title} size="lg" shape="square" decorative />
        <div className="min-w-0 flex-1">
          <h2 id={`cred-${item.id}`} className="truncate font-display text-2xl leading-tight font-semibold text-text">
            {item.title}
          </h2>
          <p className="mt-0.5 text-sm text-muted">
            {item.type === "login" ? item.folder : `${CREDENTIAL_TYPE_LABEL[item.type]}, ${item.folder}`}
          </p>
        </div>
        <div className="flex shrink-0 items-center">
          <Button variant="ghost" size="sm" onClick={onEdit}>Edit</Button>
          <IconButton
            label="Favourite"
            aria-pressed={favorite}
            icon={favorite ? <StarFilledIcon size={20} className="text-accent" /> : <StarIcon size={20} />}
            onClick={() => setFavorite((f) => !f)}
          />
          <DropdownMenu>
            <DropdownMenu.Trigger aria-label="More actions" tone="ghost" className="size-touch px-0">
              <MoreHorizontalIcon size={20} />
            </DropdownMenu.Trigger>
            <DropdownMenu.Content side="bottom" align="end">
              <DropdownMenu.Item onSelect={() => setMoveOpen(true)}>Move to another group</DropdownMenu.Item>
              <DropdownMenu.Item onSelect={() => setConfirm("archive")}>{item.archived ? "Restore" : "Archive"}</DropdownMenu.Item>
              <DropdownMenu.Separator />
              <DropdownMenu.Item tone="danger" onSelect={() => setConfirm("delete")}>Delete</DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu>
        </div>
      </header>

      {item.archived ? (
        <div className="mt-5 flex items-center justify-between gap-3 rounded-md bg-sunken px-4 py-3 text-sm text-muted">
          <span className="flex items-center gap-2"><ArchiveIcon size={16} /> Archived. It stays out of search and the security check.</span>
          <Button size="sm" variant="secondary" onClick={() => toast({ title: "Restored", tone: "success" })}>Restore</Button>
        </div>
      ) : null}

      <div className="mt-6 divide-y divide-border border-y border-border">
        {item.wifi ? (
          <>
            <Row label="Network name" actions={copyBtn("Network name")}><span className="font-mono">{item.wifi.ssid}</span></Row>
            <Row label="Security">{item.wifi.security}{item.wifi.hidden ? ", hidden network" : ""}</Row>
          </>
        ) : null}
        {item.apiKey ? (
          <>
            <Row label="Service">{item.apiKey.service}</Row>
            <Row label="Environment">{item.apiKey.environment}</Row>
          </>
        ) : null}
        {item.pinFor ? <Row label="Used for">{item.pinFor}</Row> : null}
        {item.username ? <Row label="Username" actions={copyBtn("Username")}>{item.username}</Row> : null}
        {item.email ? <Row label="Email" actions={copyBtn("Email")}>{item.email}</Row> : null}
        {item.phone ? <Row label="Phone" actions={copyBtn("Phone")}><span className="tabular">{item.phone}</span></Row> : null}
        {item.secret ? (
          <SecretRow
            label={secretLabel}
            value={item.secret}
            needsReauth={item.requireReauth}
            unlocked={unlocked}
            onNeedReauth={() => setReauthOpen(true)}
            footer={
              item.strength ? (
                <div className="pb-2">
                  <StrengthMeter strength={item.strength} />
                  {item.reusedWith.length > 0 ? (
                    <p className="mt-2 text-sm text-warning">Also used in {item.reusedWith.length} other item. Change one of them.</p>
                  ) : null}
                </div>
              ) : null
            }
          />
        ) : null}
        {item.apiKey?.expiresOn ? <Row label="Expires">{formatDate(item.apiKey.expiresOn)}</Row> : null}
        {item.url ? (
          <Row
            label="Website"
            actions={
              <IconButton
                label="Open website in a new tab"
                icon={<ExternalLinkIcon size={18} />}
                onClick={() => toast({ title: "Opens in a new tab", description: "Disabled in the design preview." })}
              />
            }
          >
            <span className="font-mono text-sm break-all">{item.url}</span>
          </Row>
        ) : null}
        {item.customFields.map((f) =>
          f.secret ? (
            <SecretRow key={f.id} label={f.label} value={f.value} needsReauth={item.requireReauth} unlocked={unlocked} onNeedReauth={() => setReauthOpen(true)} />
          ) : (
            <Row key={f.id} label={f.label} actions={copyBtn(f.label)}>{f.value}</Row>
          ),
        )}
      </div>

      {item.notes ? (
        <section className="mt-6">
          <h3 className="text-sm font-medium text-text">Notes</h3>
          <p className="mt-2 text-base whitespace-pre-line text-text">{item.notes}</p>
        </section>
      ) : null}

      {item.tags.length > 0 ? (
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tags">
          {item.tags.map((t) => <li key={t}><Badge>{t}</Badge></li>)}
        </ul>
      ) : null}

      <section className="mt-6 border-t border-border">
        <button
          type="button"
          aria-expanded={historyOpen}
          aria-controls={`cred-history-${item.id}`}
          onClick={() => setHistoryOpen((o) => !o)}
          className="flex min-h-touch w-full items-center justify-between text-sm text-muted hover:text-text"
        >
          <span>
            History
            {item.secretChangedAt ? <span className="text-subtle">, changed {relativeAge(item.secretChangedAt)}</span> : null}
          </span>
          <ChevronDownIcon size={18} className={cx("transition-transform duration-[var(--pv-dur-fast)]", historyOpen && "rotate-180")} />
        </button>
        <div id={`cred-history-${item.id}`} hidden={!historyOpen}>
          {item.history.length > 0 ? (
            <ul className="divide-y divide-border border-t border-border" aria-label="Previous passwords">
              {item.history.map((h) => (
                <li key={h.id} className="flex items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <SecretText value={h.value} revealed={historyRevealed === h.id} label="Previous password" className="text-sm" />
                    <p className="text-xs text-muted">Replaced {formatDate(h.replacedOn)}</p>
                  </div>
                  <IconButton
                    label="Show previous password"
                    aria-pressed={historyRevealed === h.id}
                    icon={historyRevealed === h.id ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
                    onClick={() => setHistoryRevealed((r) => (r === h.id ? null : h.id))}
                  />
                </li>
              ))}
            </ul>
          ) : null}
          <ol className="mt-4 flex flex-col gap-2 border-l border-border pl-4">
          {item.activity.map((a) => (
            <li key={a.id} className="text-sm">
              <span className="text-text">{a.label}</span>{" "}
              <time dateTime={a.at} className="text-muted">{formatDate(a.at)}</time>
            </li>
          ))}
          </ol>
          <p className="mt-4 pb-2 text-sm text-subtle">Created {formatDate(item.createdAt)}</p>
        </div>
      </section>

      <Dialog open={reauthOpen} onOpenChange={setReauthOpen}>
        <Dialog.Content size="sm">
          <Dialog.Close />
          <Dialog.Title>Confirm it&apos;s you</Dialog.Title>
          <Dialog.Description>This item asks for your master password before it shows secrets.</Dialog.Description>
          <form
            className="mt-5 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              setUnlocked(true);
              setReauthOpen(false);
            }}
          >
            <FieldRoot>
              <FieldLabel>Master password</FieldLabel>
              <PasswordInput autoFocus />
            </FieldRoot>
            <Dialog.Footer>
              <Dialog.Close>Cancel</Dialog.Close>
              <Button type="submit">Confirm</Button>
            </Dialog.Footer>
          </form>
        </Dialog.Content>
      </Dialog>

      <Dialog open={moveOpen} onOpenChange={setMoveOpen}>
        <Dialog.Content size="sm">
          <Dialog.Close />
          <Dialog.Title>Move to another group</Dialog.Title>
          <Dialog.Description>Only the grouping changes. The account keeps its details and history.</Dialog.Description>
          <ul className="mt-4 divide-y divide-border border-y border-border" role="list">
            {[...serviceGroups, { id: "none", name: "No group", favorite: false }].map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  disabled={g.id === item.groupId}
                  onClick={() => {
                    setMoveOpen(false);
                    toast({ title: `Moved to ${g.name}`, tone: "success" });
                  }}
                  className={cx("flex min-h-14 w-full items-center gap-3 px-1 text-left hover:bg-sunken disabled:opacity-50")}
                >
                  <Monogram name={g.name} shape="square" decorative />
                  <span className="flex-1 text-text">{g.name}</span>
                  {g.id === item.groupId ? <span className="text-sm text-muted">Current</span> : null}
                </button>
              </li>
            ))}
          </ul>
        </Dialog.Content>
      </Dialog>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        title={confirm === "delete" ? `Delete ${item.title}?` : item.archived ? `Restore ${item.title}?` : `Archive ${item.title}?`}
        body={
          confirm === "delete"
            ? "It moves to Trash for 30 days, then it's gone for good."
            : "Archived items stay in your vault but leave search and the security check."
        }
        confirmLabel={confirm === "delete" ? "Delete" : item.archived ? "Restore" : "Archive"}
        tone={confirm === "delete" ? "danger" : "default"}
        onConfirm={() => { toast({ title: confirm === "delete" ? "Moved to Trash" : "Archived", tone: "neutral" }); }}
      />
    </article>
  );
}
