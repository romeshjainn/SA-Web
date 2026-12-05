"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Checkbox,
  Field,
  PasswordInput,
  RadioGroup,
  Skeleton,
} from "@/design-system/primitives";
import {
  AlertIcon,
  CheckIcon,
  CloudCheckIcon,
  DownloadIcon,
  FileIcon,
  ShieldIcon,
  UploadIcon,
} from "@/design-system/icons";
import { useToast } from "@/design-system/overlays";
import { ErrorState } from "@/design-system/states";
import {
  backupHistory,
  backupScopes,
  lastBackupDaysAgo,
  restoreFile,
  restorePreview,
} from "@/design-data/settings-data";
import type { BackupViewState } from "./page";

const STEPS = ["Choose what to include", "Set a backup passphrase", "Download"] as const;

export function BackupView({ state }: { state: BackupViewState }) {
  const { toast } = useToast();

  if (state === "loading") {
    return (
      <div role="status" aria-label="Loading backups" className="space-y-6">
        <Skeleton shape="block" className="h-28" />
        <Skeleton shape="block" className="h-64" />
        <Skeleton shape="block" className="h-40" />
      </div>
    );
  }
  if (state === "error") {
    return (
      <ErrorState
        title="Backup details didn’t load"
        message="Your data is unchanged. We couldn’t read the backup history on this device. Try again."
        onRetry={() => toast({ title: "Retrying…" })}
      />
    );
  }

  const never = state === "empty";

  return (
    <div className="space-y-12">
      <BackupStatus never={never} />
      <ExportFlow />
      <RestoreFlow />
      {never ? null : <History />}
    </div>
  );
}

function BackupStatus({ never }: { never: boolean }) {
  if (never) {
    return (
      <section
        aria-labelledby="status-heading"
        className="rounded-lg border border-warning/40 bg-warning-soft px-5 py-5"
      >
        <div className="flex gap-3">
          <AlertIcon size={20} className="mt-0.5 shrink-0 text-warning" />
          <div>
            <h2 id="status-heading" className="font-medium text-text">
              You haven’t made a backup yet
            </h2>
            <p className="mt-1 max-w-prose text-sm text-muted">
              Takes about a minute. It&rsquo;s your way back if this device is lost.
            </p>
            <Button className="mt-4" href="#export-heading">
              Make first backup
            </Button>
          </div>
        </div>
      </section>
    );
  }
  const stale = lastBackupDaysAgo > 14;
  return (
    <section aria-labelledby="status-heading" className="border-y border-border py-5">
      <h2 id="status-heading" className="sr-only">
        Backup status
      </h2>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-pill bg-success-soft text-success">
            <CloudCheckIcon size={20} />
          </span>
          <div>
            <p className="text-sm text-muted">Last backup</p>
            <p className="font-display text-2xl text-text tabular-nums">{lastBackupDaysAgo} days ago</p>
          </div>
        </div>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-sm">
          <dt className="text-subtle">Date</dt>
          <dd className="text-text tabular-nums">{backupHistory[0]?.date}</dd>
          <dt className="text-subtle">Size</dt>
          <dd className="text-text tabular-nums">{backupHistory[0]?.size}</dd>
          <dt className="text-subtle">Reminder</dt>
          <dd className="text-text">Monthly</dd>
        </dl>
      </div>
      {stale ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-warning">
          <AlertIcon size={16} />
          You’ve added 31 items since then. Consider a fresh backup.
        </p>
      ) : null}
    </section>
  );
}

function StepMarker({ index, current }: { index: number; current: number }) {
  const done = index < current;
  const active = index === current;
  return (
    <span
      aria-hidden
      className={
        "inline-flex size-7 shrink-0 items-center justify-center rounded-pill text-xs font-medium tabular-nums " +
        (done
          ? "bg-accent text-accent-contrast"
          : active
            ? "border border-accent text-accent"
            : "border border-border text-subtle")
      }
    >
      {done ? <CheckIcon size={14} /> : index + 1}
    </span>
  );
}

function ExportFlow() {
  const { toast } = useToast();
  const [step, setStep] = useState(0);
  const [scope, setScope] = useState<string[]>(backupScopes.map((s) => s.id));
  const [pass, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);

  const selected = backupScopes.filter((s) => scope.includes(s.id));
  const items = selected.reduce((n, s) => n + s.count, 0);
  const passError =
    pass.length > 0 && pass.length < 12
      ? "Use at least 12 characters."
      : confirm.length > 0 && confirm !== pass
        ? "Passphrases don’t match."
        : null;
  const canNext = step === 0 ? scope.length > 0 : step === 1 ? pass.length >= 12 && confirm === pass : true;

  return (
    <section aria-labelledby="export-heading">
      <h2 id="export-heading" className="scroll-mt-24 font-display text-xl text-text">
        Export an encrypted backup
      </h2>
      <p className="mt-1 mb-5 max-w-prose text-sm text-subtle">One file, encrypted with a passphrase you choose.</p>

      <ol className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6" aria-label="Export steps">
        {STEPS.map((label, i) => (
          <li key={label} className="flex items-center gap-2" aria-current={i === step ? "step" : undefined}>
            <StepMarker index={i} current={done ? 3 : step} />
            <span className={i === step ? "text-sm font-medium text-text" : "text-sm text-muted"}>{label}</span>
          </li>
        ))}
      </ol>

      <div className="rounded-lg border border-border bg-raised p-5">
        {step === 0 ? (
          <fieldset>
            <legend className="mb-3 text-sm font-medium text-text">Include in this backup</legend>
            <div className="divide-y divide-border">
              {backupScopes.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 py-2">
                  <Checkbox
                    label={s.label}
                    checked={scope.includes(s.id)}
                    onChange={(e) => {
                      const c = e.currentTarget.checked;
                      setScope((prev) => (c ? [...prev, s.id] : prev.filter((x) => x !== s.id)));
                    }}
                  />
                  <span className="shrink-0 text-sm text-muted tabular-nums">
                    {s.count} · {s.size}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted tabular-nums">
              {items.toLocaleString("en-IN")} items selected
            </p>
          </fieldset>
        ) : null}

        {step === 1 ? (
          <div className="space-y-5">
            <Field required invalid={passError !== null}>
              <Field.Label>Backup passphrase</Field.Label>
              <Field.Hint>Separate from your master password. Without it, this file can’t be opened by anyone, including you.</Field.Hint>
              <PasswordInput autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} />
            </Field>
            <Field required invalid={passError !== null}>
              <Field.Label>Confirm passphrase</Field.Label>
              <PasswordInput autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
              {passError ? <Field.Error>{passError}</Field.Error> : null}
            </Field>
          </div>
        ) : null}

        {step === 2 ? (
          done ? (
            <div role="status" className="flex gap-3">
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-pill bg-success-soft text-success">
                <CheckIcon size={20} />
              </span>
              <div>
                <p className="font-medium text-text">Backup downloaded and verified</p>
                <p className="mt-1 text-sm text-muted">
                  Move the file somewhere off this device, like a USB drive or a different cloud account.
                </p>
                <Button
                  className="mt-4"
                  variant="secondary"
                  onClick={() => {
                    setDone(false);
                    setStep(0);
                    setPass("");
                    setConfirm("");
                  }}
                >
                  Start another backup
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-md border border-border bg-surface px-4 py-3">
                <FileIcon size={20} className="shrink-0 text-muted" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-mono text-sm text-text">personal-vault-2026-11-26.pvbackup</p>
                  <p className="text-sm text-muted tabular-nums">
                    {items.toLocaleString("en-IN")} items, about {scope.includes("attachments") ? "51" : "2"} MB
                  </p>
                </div>
              </div>
              <ul className="space-y-1.5 text-sm text-muted">
                <li className="flex gap-2">
                  <ShieldIcon size={16} className="mt-0.5 shrink-0" /> Encrypted with your passphrase on this device
                </li>
                <li className="flex gap-2">
                  <CheckIcon size={16} className="mt-0.5 shrink-0" /> Checked for integrity right after it’s written
                </li>
              </ul>
            </div>
          )
        ) : null}

        {!done ? (
          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between">
            <Button variant="ghost" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              Back
            </Button>
            {step < 2 ? (
              <Button disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
                Continue
              </Button>
            ) : (
              <Button
                leadingIcon={<DownloadIcon size={18} />}
                onClick={() => {
                  setDone(true);
                  toast({ title: "Backup downloaded", tone: "success" });
                }}
              >
                Download backup
              </Button>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function RestoreFlow() {
  const { toast } = useToast();
  const [stage, setStage] = useState<"pick" | "unlock" | "preview" | "done">("pick");
  const [policy, setPolicy] = useState("both");
  const [mode, setMode] = useState("merge");

  const totalNew = restorePreview.reduce((n, r) => n + r.newItems, 0);
  const totalConflicts = restorePreview.reduce((n, r) => n + r.conflicts, 0);

  return (
    <section aria-labelledby="restore-heading">
      <h2 id="restore-heading" className="font-display text-xl text-text">
        Restore from a backup
      </h2>
      <p className="mt-1 mb-5 max-w-prose text-sm text-subtle">You&rsquo;ll review every change first. Nothing is deleted.</p>

      {stage === "pick" ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border-strong bg-raised px-6 py-10 text-center">
          <UploadIcon size={24} className="text-muted" />
          <p className="text-sm text-text">Choose a .pvbackup file</p>
          <p className="text-sm text-muted">The file is opened on this device only.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <Button variant="secondary" onClick={() => setStage("unlock")}>
              Choose file
            </Button>
          </div>
        </div>
      ) : null}

      {stage === "unlock" ? (
        <form
          className="space-y-5 rounded-lg border border-border bg-raised p-5"
          onSubmit={(e) => {
            e.preventDefault();
            setStage("preview");
          }}
        >
          <div className="flex items-center gap-3">
            <FileIcon size={20} className="shrink-0 text-muted" />
            <div className="min-w-0">
              <p className="truncate font-mono text-sm text-text">{restoreFile.name}</p>
              <p className="text-sm text-muted">
                {restoreFile.size}, created {restoreFile.created}
              </p>
            </div>
          </div>
          <Field required>
            <Field.Label>Backup passphrase</Field.Label>
            <PasswordInput autoComplete="off" />
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="ghost" onClick={() => setStage("pick")}>
              Choose a different file
            </Button>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="secondary"
                onClick={() => toast({ title: "Backup verified", description: restoreFile.integrity, tone: "success" })}
              >
                Verify only
              </Button>
              <Button type="submit">Open preview</Button>
            </div>
          </div>
        </form>
      ) : null}

      {stage === "preview" ? (
        <div className="space-y-6 rounded-lg border border-border bg-raised p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">Integrity verified</Badge>
            <Badge tone="neutral">Format {restoreFile.formatVersion}</Badge>
            <span className="text-sm text-muted">{restoreFile.created}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[28rem] text-sm">
              <caption className="sr-only">What this restore will change</caption>
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th scope="col" className="py-2 pr-4 font-normal">Section</th>
                  <th scope="col" className="py-2 pr-4 text-right font-normal">In file</th>
                  <th scope="col" className="py-2 pr-4 text-right font-normal">New</th>
                  <th scope="col" className="py-2 text-right font-normal">Conflicts</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {restorePreview.map((r) => (
                  <tr key={r.label} className="border-b border-border last:border-0">
                    <th scope="row" className="py-2.5 pr-4 text-left font-normal text-text">{r.label}</th>
                    <td className="py-2.5 pr-4 text-right text-muted">{r.inFile}</td>
                    <td className="py-2.5 pr-4 text-right text-text">{r.newItems || "—"}</td>
                    <td className={"py-2.5 text-right " + (r.conflicts ? "text-warning" : "text-muted")}>
                      {r.conflicts || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <RadioGroup
            legend="Restore mode"
            name="mode"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "merge", label: "Add to my vault", description: `${totalNew} new items are added; matching items are compared.` },
              { value: "selected", label: "Only selected sections", description: "Pick sections on the next screen." },
            ]}
          />
          <RadioGroup
            legend={`When an item differs (${totalConflicts} items)`}
            name="policy"
            value={policy}
            onValueChange={setPolicy}
            options={[
              { value: "both", label: "Keep both", description: "The backup copy is added with “(restored)” in its name." },
              { value: "mine", label: "Keep my current version", description: "Skip those items from the backup." },
              { value: "backup", label: "Use the backup version", description: "Your current version moves to item history." },
            ]}
          />
          <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:justify-between">
            <Button variant="ghost" onClick={() => setStage("pick")}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setStage("done");
                toast({ title: "Restore complete", tone: "success" });
              }}
            >
              Restore {totalNew + totalConflicts} items
            </Button>
          </div>
        </div>
      ) : null}

      {stage === "done" ? (
        <div role="status" className="flex gap-3 rounded-lg border border-border bg-raised p-5">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-pill bg-success-soft text-success">
            <CheckIcon size={20} />
          </span>
          <div>
            <p className="font-medium text-text">Restore complete</p>
            <p className="mt-1 text-sm text-muted tabular-nums">
              {totalNew} items added, {totalConflicts} differences handled with “
              {policy === "both" ? "Keep both" : policy === "mine" ? "Keep my current version" : "Use the backup version"}”.
            </p>
            <Button className="mt-4" variant="secondary" onClick={() => setStage("pick")}>
              Done
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function History() {
  return (
    <section aria-labelledby="history-heading">
      <h2 id="history-heading" className="mb-3 font-display text-xl text-text">
        Previous backups
      </h2>
      <ul className="divide-y divide-border border-y border-border">
        {backupHistory.map((b) => (
          <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-text tabular-nums">{b.date}</p>
              <p className="text-sm text-muted">
                {b.scope}, {b.size}
              </p>
            </div>
            {b.verified ? <Badge tone="success">Verified</Badge> : <Badge tone="neutral">Not verified</Badge>}
          </li>
        ))}
      </ul>
    </section>
  );
}
