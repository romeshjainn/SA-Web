import { runningBuild, runningChannel } from "@/lib/ota/build-info";
import { getNativeInfo, LEGACY_NATIVE_API, type NativeInfo } from "@/lib/ota/native";
import { installedAt, readInstallRecord, recordInstall } from "@/lib/ota/record";
import { applyUpdate, isServiceWorkerSupported } from "@/lib/pwa/register";
import { OTA_MANIFEST_PATH, parseOtaManifest, type OtaBuild, type OtaStatus } from "@/lib/pwa/sw-rules";
import { isNativeAndroid } from "@/lib/sms/native";

export type UpdateStatus = OtaStatus | "unknown" | "checking" | "updating" | "download-failed" | "failed";

export type UpdateSnapshot = {
  status: UpdateStatus;
  isNative: boolean;
  native: NativeInfo | null;
  installed: OtaBuild | null;
  latest: OtaBuild | null;
  lastUpdated: string | null;
};

type OtaMessageType = "OTA_CHECK" | "OTA_STAGE" | "OTA_CONFIRM" | "OTA_CANCEL" | "OTA_FAIL";

type OtaReply = { ok: boolean; status?: OtaStatus; latest?: OtaBuild; confirmed?: OtaBuild | null };

export const CONFIRM_AFTER_MS = 3_000;
const CHECK_INTERVAL_MS = 5 * 60 * 1000;
const QUICK_TIMEOUT_MS = 20_000;
const DOWNLOAD_TIMEOUT_MS = 5 * 60 * 1000;

let snapshot: UpdateSnapshot | null = null;
let checkedAt = 0;
let checking: Promise<void> | null = null;
let bootFailed = false;
const listeners = new Set<() => void>();

export function subscribeUpdates(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getUpdateSnapshot(): UpdateSnapshot {
  if (!snapshot) {
    const isNative = isNativeAndroid();
    const record = isNative ? readInstallRecord() : null;
    snapshot = {
      status: "unknown",
      isNative,
      native: null,
      installed: record ?? runningBuild,
      latest: null,
      lastUpdated: record ? installedAt(record, undefined) : (runningBuild?.builtAt ?? null),
    };
  }
  return snapshot;
}

function update(patch: Partial<UpdateSnapshot>) {
  snapshot = { ...getUpdateSnapshot(), ...patch };
  for (const listener of listeners) listener();
}

async function loadNative() {
  const current = getUpdateSnapshot();
  if (!current.isNative || current.native) return current.native;
  const native = await getNativeInfo();
  const record = readInstallRecord();
  update({ native, ...(record ? { lastUpdated: installedAt(record, native?.builtAt) } : {}) });
  return native;
}

function applyConfirmed(confirmed: OtaBuild | null | undefined) {
  if (!confirmed) return;
  const record = recordInstall(confirmed);
  update({ installed: confirmed, lastUpdated: installedAt(record, getUpdateSnapshot().native?.builtAt) });
}

function otaMessage(type: OtaMessageType, runningId: string, native: NativeInfo | null, urls: readonly string[]) {
  return { type, runningId, channel: runningChannel, nativeApi: native?.nativeApi ?? LEGACY_NATIVE_API, urls: [...urls] };
}

async function send(type: OtaMessageType, urls: readonly string[], timeoutMs: number): Promise<OtaReply> {
  const failed: OtaReply = { ok: false };
  if (!runningBuild || !isServiceWorkerSupported()) return failed;
  const native = await loadNative();
  const registration = await navigator.serviceWorker.getRegistration();
  const worker = registration?.active;
  if (!worker) return failed;
  const message = otaMessage(type, runningBuild.id, native, urls);
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const finish = (reply: OtaReply) => {
      clearTimeout(timer);
      channel.port1.close();
      resolve(reply);
    };
    const timer = setTimeout(() => finish(failed), timeoutMs);
    channel.port1.onmessage = (event: MessageEvent<OtaReply>) => finish(event.data);
    worker.postMessage(message, [channel.port2]);
  });
}

export function markBootFailed() {
  bootFailed = true;
  if (!isNativeAndroid()) return;
  void send("OTA_FAIL", [], QUICK_TIMEOUT_MS).catch(() => undefined);
}

export function hasBootFailed() {
  return bootFailed;
}

export function cancelBoot() {
  if (!runningBuild || !isServiceWorkerSupported()) return;
  navigator.serviceWorker.controller?.postMessage(otaMessage("OTA_CANCEL", runningBuild.id, getUpdateSnapshot().native, []));
}

export async function confirmBoot(urls: readonly string[]) {
  const reply = await send("OTA_CONFIRM", urls, DOWNLOAD_TIMEOUT_MS).catch((): OtaReply => ({ ok: false }));
  if (reply.ok) applyConfirmed(reply.confirmed);
}

async function checkNative(urls: readonly string[]) {
  const checked = await send("OTA_CHECK", urls, QUICK_TIMEOUT_MS);
  if (!checked.ok || !checked.status) return update({ status: "failed" });
  applyConfirmed(checked.confirmed);
  update({ status: checked.status === "available" ? "updating" : checked.status, latest: checked.latest ?? null });
  if (checked.status === "installing" && !bootFailed && performance.now() > CONFIRM_AFTER_MS) {
    await confirmBoot(urls);
    return update({ status: getUpdateSnapshot().installed?.id === checked.latest?.id ? "current" : "failed" });
  }
  if (checked.status !== "available") return;
  const staged = await send("OTA_STAGE", urls, DOWNLOAD_TIMEOUT_MS);
  update({ status: staged.ok && staged.status ? staged.status : "download-failed", latest: staged.latest ?? checked.latest ?? null });
}

async function checkWeb() {
  const response = await fetch(OTA_MANIFEST_PATH, { cache: "no-store", credentials: "omit" });
  const latest = response.ok ? parseOtaManifest(await response.json()) : null;
  if (!latest || !runningBuild) return update({ status: "failed" });
  update({ status: latest.id === runningBuild.id ? "current" : "available", latest, lastUpdated: latest.builtAt });
}

export function checkForUpdate(urls: readonly string[], { force = false } = {}): Promise<void> {
  if (checking) return checking;
  if (!runningBuild || (!force && Date.now() - checkedAt < CHECK_INTERVAL_MS)) return Promise.resolve();
  if (navigator.onLine === false) return Promise.resolve();
  const before = getUpdateSnapshot().status;
  if (before === "unknown" || before === "failed" || before === "download-failed") update({ status: "checking" });
  checking = (getUpdateSnapshot().isNative ? checkNative(urls) : checkWeb())
    .catch(() => update({ status: "failed" }))
    .finally(() => {
      checking = null;
      const { status } = getUpdateSnapshot();
      checkedAt = status === "failed" || status === "download-failed" ? 0 : Date.now();
    });
  return checking;
}

export async function restartToUpdate() {
  const registration = isServiceWorkerSupported() ? await navigator.serviceWorker.getRegistration() : undefined;
  if (registration?.waiting) applyUpdate(registration.waiting);
  else window.location.reload();
}
