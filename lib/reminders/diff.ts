import type { PlannedNotification, ReminderPlan } from "@/lib/reminders/plan";

export type NotificationExtra = { source: string; key: string; group: string; path: string; at: number; sig: string };

export type PendingNotification = { id: number; extra?: unknown };

export type ScheduledNotification = { id: number; title: string; body: string; extra: NotificationExtra };

export type NotificationDiff = { schedule: ScheduledNotification[]; cancel: number[]; clear: number[] };

const ID_SPACE = 0x7fffffff;

function hash(text: string) {
  let value = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) value = Math.imul(value ^ text.charCodeAt(index), 0x01000193);
  return value >>> 0;
}

function signature({ title, body, at, path }: PlannedNotification) {
  return hash([title, body, at, path].join("\n")).toString(36);
}

export function readExtra(value: unknown): NotificationExtra | null {
  if (typeof value !== "object" || value === null) return null;
  const { source, key, group, path, at, sig } = value as Record<string, unknown>;
  if (typeof source !== "string" || typeof key !== "string" || typeof group !== "string") return null;
  if (typeof path !== "string" || typeof at !== "number" || typeof sig !== "string") return null;
  return { source, key, group, path, at, sig };
}

type DiffInput = ReminderPlan & { source: string; pending: PendingNotification[]; now: number; force?: boolean; prune?: boolean };

export function diffNotifications({ source, planned, activeGroups, pending, now, force = false, prune = true }: DiffInput): NotificationDiff {
  const taken = new Set(pending.map((entry) => entry.id));
  const existing = new Map<string, { id: number; extra: NotificationExtra }>();
  const diff: NotificationDiff = { schedule: [], cancel: [], clear: [] };
  const wanted = new Set(planned.map((entry) => entry.key));

  for (const { id, extra: raw } of pending) {
    const extra = readExtra(raw);
    if (!extra || extra.source !== source) continue;
    if (wanted.has(extra.key) && !existing.has(extra.key)) {
      existing.set(extra.key, { id, extra });
      continue;
    }
    if (!prune) continue;
    if (!activeGroups.has(extra.group)) {
      diff.cancel.push(id);
      diff.clear.push(id);
    } else if (extra.at > now) {
      diff.cancel.push(id);
    }
  }

  for (const entry of planned) {
    const sig = signature(entry);
    const current = existing.get(entry.key);
    if (current && current.extra.sig === sig && !force) continue;
    let id = current?.id ?? hash(entry.key) % ID_SPACE;
    if (!current) while (taken.has(id)) id = (id + 1) % ID_SPACE;
    taken.add(id);
    const { key, group, path, at } = entry;
    diff.schedule.push({ id, title: entry.title, body: entry.body, extra: { source, key, group, path, at, sig } });
  }
  return diff;
}

export function safeAppPath(value: unknown) {
  return typeof value === "string" && /^\/(?![/\\])[^\\\s]*$/.test(value) ? value : null;
}
