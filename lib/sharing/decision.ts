import type { ShareAccessAction } from "@/lib/supabase/database.types";

export type ShareAccessRecord = {
  id: string;
  user_id: string;
  password_hash: string | null;
  expires_at: string;
  revoked_at: string | null;
  allow_download: boolean;
  max_views: number | null;
  view_count: number;
};

export type ShareAccessIntent = "view" | "download";

export type ShareDenialStatus = "not_found" | "revoked" | "expired" | "exhausted" | "download_not_allowed";

export type ShareAccessDecision =
  | { kind: "deny"; status: ShareDenialStatus; log: ShareAccessAction | null }
  | { kind: "password_required" }
  | { kind: "verify_password" }
  | { kind: "allow" };

export type DecideShareAccessInput = {
  share: ShareAccessRecord | null;
  now: Date;
  intent: ShareAccessIntent;
  passwordProvided: boolean;
};

export function decideShareAccess({ share, now, intent, passwordProvided }: DecideShareAccessInput): ShareAccessDecision {
  if (!share) return { kind: "deny", status: "not_found", log: null };
  if (share.revoked_at !== null) return { kind: "deny", status: "revoked", log: "denied_revoked" };
  const expiresAt = Date.parse(share.expires_at);
  if (!Number.isFinite(expiresAt) || expiresAt <= now.getTime()) {
    return { kind: "deny", status: "expired", log: "denied_expired" };
  }
  if (intent === "view" && share.max_views !== null && share.view_count >= share.max_views) {
    return { kind: "deny", status: "exhausted", log: "denied_expired" };
  }
  if (intent === "download" && !share.allow_download) {
    return { kind: "deny", status: "download_not_allowed", log: null };
  }
  if (share.password_hash !== null) return passwordProvided ? { kind: "verify_password" } : { kind: "password_required" };
  return { kind: "allow" };
}
