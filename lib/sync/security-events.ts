import type { SupabaseClient } from "@supabase/supabase-js";
import { coarseDevice } from "@/lib/sharing/device";
import type { ClientSecurityEventKind, Database } from "@/lib/supabase/database.types";

export type SecurityEventClient = Pick<SupabaseClient<Database>, "rpc">;

export async function recordSecurityEvent(supabase: SecurityEventClient, kind: ClientSecurityEventKind): Promise<boolean> {
  try {
    const device = coarseDevice(typeof navigator === "undefined" ? null : navigator.userAgent);
    const { data, error } = await supabase.rpc("record_security_event", { p_kind: kind, p_device: device });
    return !error && data === true;
  } catch {
    return false;
  }
}
