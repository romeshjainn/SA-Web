"use client";
import { useState } from "react";
import { CheckIcon, CopyIcon, DownloadIcon, KeyIcon, MonitorIcon, RefreshIcon } from "@/design-system/icons";
import {
  Badge,
  Button,
  Checkbox,
  Field,
  IconButton,
  Input,
  PasswordInput,
  SecretText,
  Select,
  Switch,
} from "@/design-system/primitives";
import { ConfirmDialog, Dialog, useToast } from "@/design-system/overlays";
import { EmptyState } from "@/design-system/states";
import { SECURITY_SUMMARY, SESSIONS, type SessionRecord } from "@/design-data/settings";
import { PhoneIcon, TabletIcon } from "./icons";

/* ---------- Re-auth step shared by sensitive dialogs ---------- */

function ReauthStep({ onContinue, label = "Continue" }: { onContinue: () => void; label?: string }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="mt-4 flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (value) onContinue();
      }}
    >
      <Field>
        <Field.Label>Current master password</Field.Label>
        <Field.Hint>We ask again before any change that affects how your vault is protected.</Field.Hint>
        <PasswordInput name="current" autoComplete="current-password" value={value} onChange={(e) => setValue(e.target.value)} />
      </Field>
      <Dialog.Footer>
        <Dialog.Close>Cancel</Dialog.Close>
        <Button type="submit" disabled={!value}>
          {label}
        </Button>
      </Dialog.Footer>
    </form>
  );
}

/* ---------- Master password ---------- */

function strength(pw: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  let s = 0;
  if (pw.length >= 12) s++;
  if (pw.length >= 16) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  const score = Math.min(s, 4) as 0 | 1 | 2 | 3 | 4;
  const labels = ["Too weak", "Weak", "Fair", "Good", "Strong"] as const;
  return { score, label: labels[score] };
}

export function MasterPasswordPanel() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"auth" | "new" | "done">("auth");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const s = strength(next);
  const mismatch = confirm.length > 0 && confirm !== next;

  function openDialog() {
    setStep("auth");
    setNext("");
    setConfirm("");
    setOpen(true);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-raised px-4 py-4">
        <div>
          <p className="text-base text-text">Master password</p>
          <p className="text-sm text-muted tabular">Last changed {SECURITY_SUMMARY.passwordChanged}</p>
        </div>
        <Button variant="secondary" onClick={openDialog} aria-haspopup="dialog">
          Change master password
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Content size="md">
          <Dialog.Close />
          <Dialog.Title>{step === "done" ? "Master password changed" : "Change master password"}</Dialog.Title>
          {step === "auth" ? (
            <>
              <Dialog.Description>Step 1 of 2. Confirm it&rsquo;s you.</Dialog.Description>
              <ReauthStep onContinue={() => setStep("new")} />
            </>
          ) : null}
          {step === "new" ? (
            <>
              <Dialog.Description>
                Step 2 of 2. Your items stay as they are; only the key that unlocks them is re-wrapped with the new password.
              </Dialog.Description>
              <form
                className="mt-4 flex flex-col gap-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (s.score >= 3 && confirm === next) setStep("done");
                }}
              >
                <Field>
                  <Field.Label>New master password</Field.Label>
                  <Field.Hint>Four or more unrelated words work well. We can&rsquo;t reset it for you.</Field.Hint>
                  <PasswordInput name="new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
                </Field>
                <div aria-live="polite">
                  <div className="flex gap-1" aria-hidden="true">
                    {[1, 2, 3, 4].map((i) => (
                      <span
                        key={i}
                        className={
                          "h-1 flex-1 rounded-pill " +
                          (i <= s.score ? (s.score >= 3 ? "bg-success" : s.score === 2 ? "bg-warning" : "bg-danger") : "bg-sunken")
                        }
                      />
                    ))}
                  </div>
                  <p className="mt-1 text-sm text-muted">{next ? `Strength: ${s.label}` : "Strength appears as you type."}</p>
                </div>
                <Field invalid={mismatch}>
                  <Field.Label>Type it again</Field.Label>
                  <PasswordInput name="confirm" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                  {mismatch ? <Field.Error>The two passwords don&rsquo;t match.</Field.Error> : null}
                </Field>
                <Dialog.Footer>
                  <Dialog.Close>Cancel</Dialog.Close>
                  <Button type="submit" disabled={s.score < 3 || confirm !== next}>
                    Change password
                  </Button>
                </Dialog.Footer>
              </form>
            </>
          ) : null}
          {step === "done" ? (
            <>
              <Dialog.Description>
                Use it next time you unlock. Other devices will ask for it the next time they lock. Your recovery key still works.
              </Dialog.Description>
              <Dialog.Footer>
                <Dialog.Close>Done</Dialog.Close>
              </Dialog.Footer>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog>
    </>
  );
}

/* ---------- Recovery key ---------- */

export function RecoveryKeyPanel() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"auth" | "warn" | "show">("auth");
  const [revealed, setRevealed] = useState(false);
  const [stored, setStored] = useState(false);
  const { toast } = useToast();

  function openDialog() {
    setStep("auth");
    setRevealed(false);
    setStored(false);
    setOpen(true);
  }

  return (
    <>
      <div className="rounded-lg border border-border bg-raised px-4 py-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex gap-3">
            <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-pill bg-success-soft text-success">
              <CheckIcon size={18} />
            </span>
            <div>
              <p className="text-base text-text">Recovery key saved</p>
              <p className="text-sm text-muted tabular">Created {SECURITY_SUMMARY.recoveryKeyCreated}</p>
            </div>
          </div>
          <Button variant="secondary" leadingIcon={<RefreshIcon size={18} />} onClick={openDialog} aria-haspopup="dialog">
            Generate a new key
          </Button>
        </div>
        <p className="mt-3 max-w-prose text-sm text-pretty text-subtle">The only way back in if you forget your master password.</p>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Content size="md" dismissOnBackdrop={step !== "show"}>
          <Dialog.Close />
          <Dialog.Title>New recovery key</Dialog.Title>
          {step === "auth" ? (
            <>
              <Dialog.Description>Confirm it&rsquo;s you first.</Dialog.Description>
              <ReauthStep onContinue={() => setStep("warn")} />
            </>
          ) : null}
          {step === "warn" ? (
            <>
              <Dialog.Description>Your current recovery key stops working as soon as the new one is made.</Dialog.Description>
              <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-muted">
                <li>Destroy any printed or saved copy of the old key.</li>
                <li>Store the new key somewhere other than this device.</li>
              </ul>
              <Dialog.Footer>
                <Dialog.Close>Cancel</Dialog.Close>
                <Button onClick={() => setStep("show")}>Make new key</Button>
              </Dialog.Footer>
            </>
          ) : null}
          {step === "show" ? (
            <>
              <Dialog.Description>Write it down or download it. We won&rsquo;t show it again.</Dialog.Description>
              <div className="mt-4 rounded-md border border-border bg-sunken px-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-lg tracking-wide">
                    <SecretText value={SECURITY_SUMMARY.recoveryKeySample} revealed={revealed} label="Recovery key" />
                  </span>
                  <div className="flex shrink-0">
                    <IconButton
                      label="Show recovery key"
                      aria-pressed={revealed}
                      icon={<KeyIcon size={20} />}
                      onClick={() => setRevealed((r) => !r)}
                    />
                    <IconButton
                      label="Copy recovery key"
                      icon={<CopyIcon size={20} />}
                      onClick={() => toast({ title: "Copied", description: "Clears from the clipboard in 30 seconds.", tone: "success" })}
                    />
                  </div>
                </div>
              </div>
              <div className="mt-3">
                <Button variant="ghost" size="sm" leadingIcon={<DownloadIcon size={18} />}>
                  Download as a text file
                </Button>
              </div>
              <div className="mt-4">
                <Checkbox label="I've stored this key somewhere safe" checked={stored} onChange={(e) => setStored(e.target.checked)} />
              </div>
              <Dialog.Footer>
                <Button
                  disabled={!stored}
                  onClick={() => {
                    setOpen(false);
                    toast({ title: "New recovery key saved", tone: "success" });
                  }}
                >
                  Done
                </Button>
              </Dialog.Footer>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog>
    </>
  );
}

/* ---------- Locking and privacy ---------- */

export function LockingPanel() {
  const [tabHidden, setTabHidden] = useState(true);
  const [blur, setBlur] = useState(true);
  const [clip, setClip] = useState("30");
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field>
          <Field.Label>Lock after inactivity</Field.Label>
          <Select name="autolock" defaultValue="5">
            <option value="1">1 minute</option>
            <option value="5">5 minutes</option>
            <option value="15">15 minutes</option>
            <option value="30">30 minutes</option>
            <option value="60">1 hour</option>
          </Select>
        </Field>
        <Field>
          <Field.Label>Clear copied items after</Field.Label>
          <Select name="clipboard" value={clip} onChange={(e) => setClip(e.target.value)}>
            <option value="15">15 seconds</option>
            <option value="30">30 seconds</option>
            <option value="60">1 minute</option>
            <option value="120">2 minutes</option>
            <option value="never">Don&rsquo;t clear</option>
          </Select>
          {clip === "never" ? (
            <Field.Hint>Copied passwords stay on your clipboard until something else replaces them.</Field.Hint>
          ) : (
            <Field.Hint>Only if the clipboard still holds what you copied.</Field.Hint>
          )}
        </Field>
      </div>
      <div className="flex flex-col gap-2">
        <Switch
          label="Lock when I switch tabs or apps"
          description="Safer on shared computers."
          checked={tabHidden}
          onCheckedChange={setTabHidden}
        />
        <Switch
          label="Privacy blur"
          description="Hides the vault in screen sharing and the app switcher."
          checked={blur}
          onCheckedChange={setBlur}
        />
      </div>
    </div>
  );
}

/* ---------- Sessions ---------- */

function DeviceIcon({ kind }: { kind: SessionRecord["kind"] }) {
  if (kind === "phone") return <PhoneIcon size={20} />;
  if (kind === "tablet") return <TabletIcon size={20} />;
  return <MonitorIcon size={20} />;
}

export function SessionsPanel({ initial = SESSIONS }: { initial?: SessionRecord[] }) {
  const [sessions, setSessions] = useState(initial);
  const [target, setTarget] = useState<SessionRecord | null>(null);
  const [allOpen, setAllOpen] = useState(false);
  const { toast } = useToast();
  const others = sessions.filter((s) => !s.current);

  return (
    <>
      <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-raised">
        {sessions.map((s) => (
          <li key={s.id} className="flex min-h-14 flex-wrap items-center gap-3 px-4 py-3">
            <span className="text-muted">
              <DeviceIcon kind={s.kind} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="flex items-center gap-2 text-base text-text">
                {s.browser} on {s.os}
                {s.current ? <Badge tone="accent">This device</Badge> : null}
              </span>
              <span className="text-sm text-muted tabular">
                Signed in {s.signedIn}. {s.lastActive}.
              </span>
            </span>
            {s.current ? null : (
              <Button variant="ghost" size="sm" onClick={() => setTarget(s)}>
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      {others.length === 0 ? (
        <p className="mt-3 text-sm text-muted">Only this device is signed in.</p>
      ) : (
        <div className="mt-4">
          <Button variant="secondary" onClick={() => setAllOpen(true)}>
            Sign out all other sessions
          </Button>
        </div>
      )}
      <p className="mt-3 text-sm text-subtle">Browser and device type only. No location.</p>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(o) => {
          if (!o) setTarget(null);
        }}
        title="Sign out this session?"
        body={target ? `${target.browser} on ${target.os} will be signed out and locked straight away.` : ""}
        confirmLabel="Sign out"
        tone="danger"
        onConfirm={() => {
          if (target) setSessions((list) => list.filter((x) => x.id !== target.id));
          toast({ title: "Session signed out", tone: "success" });
        }}
      />
      <ConfirmDialog
        open={allOpen}
        onOpenChange={setAllOpen}
        title={`Sign out ${others.length} other sessions?`}
        body="Every device except this one will be signed out and locked. Unsynced changes on those devices stay on them until they sign in again."
        confirmLabel="Sign out all others"
        tone="danger"
        onConfirm={() => {
          setSessions((list) => list.filter((x) => x.current));
          toast({ title: "Other sessions signed out", tone: "success" });
        }}
      />
    </>
  );
}

export function SessionsEmpty() {
  return <EmptyState title="Only this device" description="No other browsers are signed in to your account." level={3} />;
}

/* ---------- Danger zone ---------- */

const PHRASE = "delete my vault";

export function DeleteAccountPanel() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<"explain" | "auth" | "done">("explain");
  const [typed, setTyped] = useState("");

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-danger bg-danger-soft px-4 py-4">
        <div className="max-w-prose">
          <p className="text-base text-text">Delete account and vault</p>
          <p className="text-sm text-muted">Removes everything we hold. Can&rsquo;t be undone.</p>
        </div>
        <Button
          variant="danger"
          aria-haspopup="dialog"
          onClick={() => {
            setStep("explain");
            setTyped("");
            setOpen(true);
          }}
        >
          Delete account
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <Dialog.Content size="md" role="alertdialog">
          <Dialog.Close />
          <Dialog.Title>{step === "done" ? "Account deleted" : "Delete your account?"}</Dialog.Title>
          {step === "explain" ? (
            <>
              <Dialog.Description>This deletes, on every device and on our servers:</Dialog.Description>
              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
                <li>All 1,284 items and 46 attached files</li>
                <li>Share links, passkeys and signed-in sessions</li>
                <li>Encrypted backup snapshots we store for you</li>
              </ul>
              <p className="mt-3 text-sm text-muted">Backup files you downloaded are not affected. Export one first if you want a copy.</p>
              <form
                className="mt-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (typed.trim().toLowerCase() === PHRASE) setStep("auth");
                }}
              >
                <Field>
                  <Field.Label>
                    Type <span className="font-mono text-text">{PHRASE}</span> to continue
                  </Field.Label>
                  <Input name="confirm-phrase" autoComplete="off" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} />
                </Field>
                <Dialog.Footer>
                  <Dialog.Close>Cancel</Dialog.Close>
                  <Button type="submit" variant="danger" disabled={typed.trim().toLowerCase() !== PHRASE}>
                    Continue
                  </Button>
                </Dialog.Footer>
              </form>
            </>
          ) : null}
          {step === "auth" ? (
            <>
              <Dialog.Description>Last step. Confirm with your master password.</Dialog.Description>
              <ReauthStep label="Delete permanently" onContinue={() => setStep("done")} />
            </>
          ) : null}
          {step === "done" ? (
            <>
              <Dialog.Description>Design preview: in the working app you would now be signed out everywhere.</Dialog.Description>
              <Dialog.Footer>
                <Dialog.Close>Close</Dialog.Close>
              </Dialog.Footer>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog>
    </>
  );
}
