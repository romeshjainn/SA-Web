import { CircleAlert } from "lucide-react";
import { plural } from "@/lib/format";
import type { BackupEntryFailure, BackupFailureReason } from "@/lib/backup";

const REASONS: Record<BackupFailureReason, string> = {
  invalid_entry: "couldn't be read",
  decrypt_failed: "couldn't be decrypted",
  fetch_failed: "couldn't be downloaded",
  integrity_failed: "failed the integrity check",
  quota_exceeded: "couldn't be saved because storage is full",
  write_failed: "couldn't be saved",
};

export function summarizeFailures(failures: readonly BackupEntryFailure[]) {
  const groups = new Map<string, { kind: BackupEntryFailure["kind"]; reason: BackupFailureReason; count: number }>();
  for (const failure of failures) {
    const key = `${failure.kind}:${failure.reason}`;
    const group = groups.get(key) ?? { kind: failure.kind, reason: failure.reason, count: 0 };
    group.count++;
    groups.set(key, group);
  }
  return [...groups.values()].map((group) => `${plural(group.count, group.kind === "item" ? "item" : "file")} ${REASONS[group.reason]}`);
}

type BackupFailuresProps = { title: string; failures: readonly BackupEntryFailure[] };

export function BackupFailures({ title, failures }: BackupFailuresProps) {
  if (failures.length === 0) return null;
  return (
    <div role="alert" className="space-y-1.5 rounded-lg border border-warning/25 bg-warning/5 px-3 py-2.5 text-sm">
      <p className="flex items-center gap-2 font-medium text-warning">
        <CircleAlert className="size-4 shrink-0" aria-hidden />
        {title}
      </p>
      <ul className="list-disc space-y-0.5 pl-10 text-xs/5 text-muted-foreground">
        {summarizeFailures(failures).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
