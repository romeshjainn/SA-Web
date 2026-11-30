import "server-only";
import type { ShareAccessAction } from "@/lib/supabase/database.types";
import { createLogger } from "@/lib/security/logger";
import { SHARE_BUNDLE_OBJECT, SHARE_RATE_LIMITS } from "../constants";
import { checkShareExpiry, createShareRequestSchema, shareIdSchema } from "../schemas";
import { listShareObjects, removeShareFolder, type VaultSupabaseClient } from "../storage";
import { hashShareToken } from "../token";
import { hashSharePassword } from "./password";

const log = createLogger("shares.owner");

export type OwnerResult = { httpStatus: number; body: Record<string, unknown> };

export type NewShareRow = {
  id: string;
  user_id: string;
  token_hash: string;
  password_hash: string | null;
  expires_at: string;
  allow_download: boolean;
  max_views: number | null;
};

export type CreateShareStore = {
  rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean>;
  bundleUploaded(userId: string, shareId: string): Promise<boolean>;
  insertShare(row: NewShareRow): Promise<"ok" | "conflict">;
};

export async function handleCreateShare(
  body: unknown,
  userId: string,
  store: CreateShareStore,
  now: Date = new Date(),
): Promise<OwnerResult> {
  const parsed = createShareRequestSchema.safeParse(body);
  if (!parsed.success) return { httpStatus: 400, body: { error: "invalid_request" } };
  const request = parsed.data;

  const expiry = checkShareExpiry(request.expiresAt, now);
  if (!expiry.ok) return { httpStatus: 400, body: { error: "invalid_expiry", reason: expiry.reason } };

  const { max, windowSeconds } = SHARE_RATE_LIMITS.create;
  if (!(await store.rateLimit(`share:create:${userId}`, max, windowSeconds))) {
    return { httpStatus: 429, body: { error: "rate_limited", retryAfter: windowSeconds } };
  }

  if (!(await store.bundleUploaded(userId, request.id))) {
    return { httpStatus: 409, body: { error: "bundle_missing" } };
  }

  const row: NewShareRow = {
    id: request.id,
    user_id: userId,
    token_hash: await hashShareToken(request.token),
    password_hash: request.password ? await hashSharePassword(request.password) : null,
    expires_at: expiry.expiresAt.toISOString(),
    allow_download: request.allowDownload,
    max_views: request.maxViews,
  };
  const outcome = await store.insertShare(row);
  if (outcome === "conflict") return { httpStatus: 409, body: { error: "conflict" } };
  return {
    httpStatus: 201,
    body: { id: row.id, expiresAt: row.expires_at, allowDownload: row.allow_download, maxViews: row.max_views },
  };
}

export function createSupabaseCreateStore(user: VaultSupabaseClient, admin: VaultSupabaseClient): CreateShareStore {
  return {
    async rateLimit(key, max, windowSeconds) {
      const { data, error } = await admin.rpc("check_rate_limit", { p_key: key, p_max: max, p_window_seconds: windowSeconds });
      if (error) throw new Error("Rate limit check failed.", { cause: error });
      return data === true;
    },
    async bundleUploaded(userId, shareId) {
      const names = await listShareObjects(user, userId, shareId);
      return names.includes(SHARE_BUNDLE_OBJECT);
    },
    async insertShare(row) {
      const { error } = await user.from("shares").insert(row);
      if (!error) return "ok";
      if (error.code === "23505") return "conflict";
      throw new Error("Share insert failed.", { cause: error });
    },
  };
}

export type RevokeShareStore = {
  revoke(shareId: string): Promise<"revoked" | "already_revoked" | "not_found">;
  removeContent(userId: string, shareId: string): Promise<void>;
};

export async function handleRevokeShare(rawId: string, userId: string, store: RevokeShareStore): Promise<OwnerResult> {
  const parsed = shareIdSchema.safeParse(rawId);
  if (!parsed.success) return { httpStatus: 404, body: { error: "not_found" } };
  const outcome = await store.revoke(parsed.data);
  if (outcome === "not_found") return { httpStatus: 404, body: { error: "not_found" } };
  try {
    await store.removeContent(userId, parsed.data);
  } catch (error) {
    log.error("share content removal failed", { shareId: parsed.data, error });
    return { httpStatus: 200, body: { id: parsed.data, revoked: true, contentRemoved: false } };
  }
  return { httpStatus: 200, body: { id: parsed.data, revoked: true, contentRemoved: true } };
}

export function createSupabaseRevokeStore(user: VaultSupabaseClient): RevokeShareStore {
  return {
    async revoke(shareId) {
      const { data, error } = await user
        .from("shares")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", shareId)
        .is("revoked_at", null)
        .select("id");
      if (error) throw new Error("Share revoke failed.", { cause: error });
      if (data.length > 0) return "revoked";
      const { data: existing, error: lookupError } = await user.from("shares").select("id").eq("id", shareId).maybeSingle();
      if (lookupError) throw new Error("Share lookup failed.", { cause: lookupError });
      return existing ? "already_revoked" : "not_found";
    },
    async removeContent(userId, shareId) {
      await removeShareFolder(user, userId, shareId);
    },
  };
}

export type OwnerShareSummary = {
  id: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  allowDownload: boolean;
  maxViews: number | null;
  viewCount: number;
  hasPassword: boolean;
  activity: { id: number; action: ShareAccessAction; device: string | null; at: string }[];
};

const ACTIVITY_LIMIT = 500;

export async function listOwnerShares(user: VaultSupabaseClient): Promise<OwnerShareSummary[]> {
  const { data: shares, error } = await user
    .from("shares")
    .select("id, created_at, expires_at, revoked_at, allow_download, max_views, view_count, password_hash")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error("Share listing failed.", { cause: error });
  if (shares.length === 0) return [];

  const { data: activity, error: activityError } = await user
    .from("share_access_log")
    .select("id, share_id, action, device, at")
    .in(
      "share_id",
      shares.map((share) => share.id),
    )
    .order("at", { ascending: false })
    .limit(ACTIVITY_LIMIT);
  if (activityError) throw new Error("Share activity listing failed.", { cause: activityError });

  const byShare = new Map<string, OwnerShareSummary["activity"]>();
  for (const entry of activity) {
    const list = byShare.get(entry.share_id) ?? [];
    list.push({ id: entry.id, action: entry.action, device: entry.device, at: entry.at });
    byShare.set(entry.share_id, list);
  }

  return shares.map((share) => ({
    id: share.id,
    createdAt: share.created_at,
    expiresAt: share.expires_at,
    revokedAt: share.revoked_at,
    allowDownload: share.allow_download,
    maxViews: share.max_views,
    viewCount: share.view_count,
    hasPassword: share.password_hash !== null,
    activity: byShare.get(share.id) ?? [],
  }));
}
