import { diffNotifications, readExtra, safeAppPath } from "@/lib/reminders/diff";
import type { ReminderPlan } from "@/lib/reminders/plan";

export type ReminderPermission = "granted" | "denied" | "prompt";

type CapacitorWindow = Window & {
  Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string; isPluginAvailable?: (name: string) => boolean };
};

export type ReminderChannel = { id: string; name: string; description: string };

const PAYMENT_CHANNEL: ReminderChannel = {
  id: "payment-reminders",
  name: "Payment reminders",
  description: "Credit card bills that are due soon",
};
const LAST_TAP_KEY = "vault:last-reminder-tap";

const loadPlugin = () => import("@capacitor/local-notifications");

export function remindersSupported() {
  if (typeof window === "undefined") return false;
  const { Capacitor } = window as CapacitorWindow;
  return (
    Capacitor?.isNativePlatform?.() === true &&
    Capacitor.getPlatform?.() === "android" &&
    Capacitor.isPluginAvailable?.("LocalNotifications") === true
  );
}

let permission: ReminderPermission | null = null;
const listeners = new Set<() => void>();

function setPermission(next: ReminderPermission) {
  if (next === permission) return;
  permission = next;
  for (const listener of listeners) listener();
}

export function subscribeReminderPermission(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getReminderPermission() {
  return permission;
}

export async function refreshReminderPermission(): Promise<ReminderPermission | null> {
  if (!remindersSupported()) return null;
  const { LocalNotifications } = await loadPlugin();
  const { display } = await LocalNotifications.checkPermissions();
  if (display === "granted") setPermission((await LocalNotifications.areEnabled()).value ? "granted" : "denied");
  else setPermission(display === "prompt" ? "prompt" : "denied");
  return permission;
}

export async function requestReminderPermission(): Promise<ReminderPermission | null> {
  if (!remindersSupported()) return null;
  const { LocalNotifications } = await loadPlugin();
  const { display } = await LocalNotifications.requestPermissions();
  setPermission(display === "granted" ? "granted" : "denied");
  return permission;
}

export async function openNotificationSettings() {
  if (!remindersSupported()) return;
  const { registerPlugin } = await import("@capacitor/core");
  await registerPlugin<{ openSettings(): Promise<void> }>("SmsReader").openSettings();
}

let queue: Promise<unknown> = Promise.resolve();
let generation = 0;
const rebuilt = new Set<string>();

function enqueue(run: () => Promise<void>): Promise<void> {
  const next = queue.then(run, run);
  queue = next.catch(() => undefined);
  return next;
}

export type SyncNotificationsInput = ReminderPlan & { source: string; prune?: boolean; channel?: ReminderChannel; exact?: boolean };

export function syncNotifications({
  source,
  planned,
  activeGroups,
  prune = true,
  channel = PAYMENT_CHANNEL,
  exact = false,
}: SyncNotificationsInput): Promise<void> {
  if (!remindersSupported()) return Promise.resolve();
  const started = generation;
  return enqueue(async () => {
    if (started !== generation) return;
    const { LocalNotifications } = await loadPlugin();
    const state = await refreshReminderPermission();
    const { notifications: pending } = await LocalNotifications.getPending();
    const now = Date.now();
    const diff = diffNotifications({
      source,
      planned: planned.filter((entry) => entry.at > now),
      activeGroups,
      pending,
      now,
      prune,
      force: !rebuilt.has(source),
    });
    if (diff.cancel.length) await LocalNotifications.cancel({ notifications: diff.cancel.map((id) => ({ id })) });
    if (diff.clear.length) await LocalNotifications.removeDeliveredNotificationsById({ ids: diff.clear });
    if (state !== "granted") return;
    if (diff.schedule.length) {
      await LocalNotifications.createChannel({ ...channel, importance: 4, visibility: 0 });
      await LocalNotifications.schedule({
        notifications: diff.schedule.map(({ id, title, body, extra }) => ({
          id,
          title,
          body,
          extra,
          channelId: channel.id,
          isExactNotification: exact,
          schedule: { at: new Date(extra.at), allowWhileIdle: true },
        })),
      });
    }
    rebuilt.add(source);
  });
}

export function cancelAllNotifications(): Promise<void> {
  if (!remindersSupported()) return Promise.resolve();
  generation++;
  return enqueue(async () => {
    const { LocalNotifications } = await loadPlugin();
    await LocalNotifications.cancelAll();
    await LocalNotifications.removeAllDeliveredNotifications();
    rebuilt.clear();
  });
}

function alreadyHandled(tap: string) {
  try {
    if (localStorage.getItem(LAST_TAP_KEY) === tap) return true;
    localStorage.setItem(LAST_TAP_KEY, tap);
  } catch {}
  return false;
}

export function onReminderTap(navigate: (path: string) => void): () => void {
  if (!remindersSupported()) return () => undefined;
  let active = true;
  let stop: (() => void) | undefined;
  void loadPlugin()
    .then(({ LocalNotifications }) => {
      if (!active) return undefined;
      return LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
        const extra = readExtra(notification?.extra);
        const path = safeAppPath(extra?.path);
        if (!extra || !path || alreadyHandled(`${extra.key}:${extra.at}`)) return;
        navigate(path);
      });
    })
    .then((handle) => {
      if (!handle) return;
      if (active) stop = () => void handle.remove();
      else void handle.remove();
    })
    .catch(() => undefined);
  return () => {
    active = false;
    stop?.();
  };
}
