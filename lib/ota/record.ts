import type { OtaBuild } from "@/lib/pwa/sw-rules";

export const OTA_RECORD_KEY = "vault:ota-installed";
export const OTA_NOTIFIED_KEY = "vault:ota-notified";

export type InstallRecord = OtaBuild & { installedAt: string | null };

function isText(value: unknown): value is string {
  return typeof value === "string";
}

export function readInstallRecord(): InstallRecord | null {
  try {
    const data = JSON.parse(window.localStorage.getItem(OTA_RECORD_KEY) ?? "null") as Partial<InstallRecord> | null;
    if (!data || !isText(data.id) || !isText(data.version) || !isText(data.commit) || !isText(data.builtAt)) return null;
    return { id: data.id, version: data.version, commit: data.commit, builtAt: data.builtAt, installedAt: isText(data.installedAt) ? data.installedAt : null };
  } catch {
    return null;
  }
}

export function recordInstall(build: OtaBuild, now = new Date().toISOString()): InstallRecord {
  const previous = readInstallRecord();
  if (previous?.id === build.id) return previous;
  const record: InstallRecord = { ...build, installedAt: previous ? now : null };
  try {
    window.localStorage.setItem(OTA_RECORD_KEY, JSON.stringify(record));
  } catch {
    return record;
  }
  return record;
}

export function markNotified(id: string): boolean {
  try {
    if (window.localStorage.getItem(OTA_NOTIFIED_KEY) === id) return false;
    window.localStorage.setItem(OTA_NOTIFIED_KEY, id);
    return true;
  } catch {
    return false;
  }
}

export function installedAt(record: InstallRecord, nativeBuiltAt: string | undefined): string {
  const updated = record.installedAt ?? record.builtAt;
  return nativeBuiltAt && Date.parse(nativeBuiltAt) > Date.parse(updated) ? nativeBuiltAt : updated;
}
