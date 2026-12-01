import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Tables } from "@/lib/supabase/database.types";
import { coarseDevice } from "@/lib/sharing/device";

export const DEVICE_ID_KEY_PREFIX = "vault:device-id:";

export type DeviceRow = Pick<
  Tables<"devices">,
  "id" | "label" | "created_at" | "last_seen_at" | "offline_enabled" | "trusted" | "session_id" | "revoked_at"
>;
export type DevicesClient = Pick<SupabaseClient<Database>, "from">;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEVICE_COLUMNS = "id,label,created_at,last_seen_at,offline_enabled,trusted,session_id,revoked_at";

type DeviceStorage = Pick<Storage, "getItem" | "setItem"> & Partial<Pick<Storage, "removeItem">>;

function defaultStorage(): DeviceStorage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

export function deviceIdFor(userId: string, storage: DeviceStorage | null = defaultStorage(), create = () => crypto.randomUUID()): string {
  const key = `${DEVICE_ID_KEY_PREFIX}${userId}`;
  try {
    const existing = storage?.getItem(key);
    if (existing && UUID_RE.test(existing)) return existing;
  } catch {}
  const id = create();
  try {
    storage?.setItem(key, id);
  } catch {}
  return id;
}

export function rotateDeviceId(userId: string, storage: DeviceStorage | null = defaultStorage(), create = () => crypto.randomUUID()): string {
  try {
    storage?.removeItem?.(`${DEVICE_ID_KEY_PREFIX}${userId}`);
  } catch {}
  return deviceIdFor(userId, storage, create);
}

export function deviceLabel(userAgent: string | undefined = typeof navigator === "undefined" ? undefined : navigator.userAgent) {
  return coarseDevice(userAgent).slice(0, 64);
}

export class DevicesError extends Error {
  constructor() {
    super("Devices couldn't be loaded");
    this.name = "DevicesError";
  }
}

function isDeviceRevokedError(error: { message?: string | null } | null | undefined) {
  return Boolean(error?.message?.includes("VAULT_DEVICE_REVOKED"));
}

type RegisterInput = {
  id: string;
  userId: string;
  label: string;
  offlineEnabled: boolean;
  sessionId?: string | null;
  now?: Date;
  rotate?: () => string;
};

export async function registerDevice(supabase: DevicesClient, input: RegisterInput): Promise<string> {
  const upsert = (id: string) =>
    supabase.from("devices").upsert(
      {
        id,
        user_id: input.userId,
        label: input.label,
        last_seen_at: (input.now ?? new Date()).toISOString(),
        offline_enabled: input.offlineEnabled,
      },
      { onConflict: "id" },
    );

  let id = input.id;
  let { error } = await upsert(id);
  if (error && isDeviceRevokedError(error)) {
    id = (input.rotate ?? (() => rotateDeviceId(input.userId)))();
    ({ error } = await upsert(id));
  }
  if (error) throw new DevicesError();

  if (input.sessionId && UUID_RE.test(input.sessionId)) {
    const { error: bindError } = await supabase
      .from("devices")
      .update({ session_id: input.sessionId })
      .eq("id", id)
      .or(`session_id.is.null,session_id.neq.${input.sessionId}`);
    if (bindError) throw new DevicesError();
  }
  return id;
}

export async function listDevices(supabase: DevicesClient): Promise<DeviceRow[]> {
  const { data, error } = await supabase.from("devices").select(DEVICE_COLUMNS).order("last_seen_at", { ascending: false }).limit(100);
  if (error) throw new DevicesError();
  return data ?? [];
}

export async function setDeviceOfflineFlag(supabase: DevicesClient, id: string, offlineEnabled: boolean): Promise<void> {
  const { error } = await supabase.from("devices").update({ offline_enabled: offlineEnabled }).eq("id", id);
  if (error) throw new DevicesError();
}

export async function setDeviceTrusted(supabase: DevicesClient, id: string, trusted: boolean): Promise<void> {
  const { data, error } = await supabase.from("devices").update({ trusted }).eq("id", id).select("trusted");
  if (error || data?.[0]?.trusted !== trusted) throw new DevicesError();
}

export async function removeDevice(supabase: DevicesClient, id: string): Promise<void> {
  const { error } = await supabase.from("devices").delete().eq("id", id);
  if (error) throw new DevicesError();
}
