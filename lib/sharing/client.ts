import { randomId } from "@/lib/crypto/random";
import type { VaultDocument } from "@/lib/types";
import { SHARE_BUCKET } from "./constants";
import { createShareBundle, type ShareAttachmentFetcher } from "./bundle";
import { shareBundlePath, shareObjectPath, removeShareFolder, type VaultSupabaseClient } from "./storage";
import { buildShareUrl, generateShareKey, generateShareToken } from "./token";

export type ShareRequestErrorCode =
  | "invalid_request"
  | "invalid_expiry"
  | "rate_limited"
  | "bundle_missing"
  | "conflict"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "upload_failed"
  | "unavailable";

const REQUEST_ERROR_MESSAGES: Record<ShareRequestErrorCode, string> = {
  invalid_request: "The share settings weren't accepted. Check them and try again.",
  invalid_expiry: "Choose an expiry between 1 hour and 90 days from now.",
  rate_limited: "You're creating links too quickly. Try again in a little while.",
  bundle_missing: "The encrypted documents didn't finish uploading. Try again.",
  conflict: "Something went wrong creating the link. Try again.",
  unauthorized: "Your session ended. Sign in again to share.",
  forbidden: "This request was blocked. Reload the page and try again.",
  not_found: "That share link no longer exists.",
  upload_failed: "The encrypted documents couldn't be uploaded. Check your connection and try again.",
  unavailable: "Sharing is unavailable right now. Try again shortly.",
};

export class ShareRequestError extends Error {
  readonly code: ShareRequestErrorCode;
  constructor(code: ShareRequestErrorCode) {
    super(REQUEST_ERROR_MESSAGES[code]);
    this.name = "ShareRequestError";
    this.code = code;
  }
}

function errorCodeOf(value: unknown, status: number): ShareRequestErrorCode {
  const code = typeof value === "object" && value !== null ? (value as { error?: unknown }).error : undefined;
  if (typeof code === "string" && code in REQUEST_ERROR_MESSAGES) return code as ShareRequestErrorCode;
  if (status === 401) return "unauthorized";
  if (status === 404) return "not_found";
  return "unavailable";
}

async function postJson(fetchImpl: typeof fetch, url: string, body?: unknown): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      credentials: "same-origin",
    });
  } catch {
    throw new ShareRequestError("unavailable");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ShareRequestError(errorCodeOf(data, response.status));
  return data;
}

export type CreateShareLinkInput = {
  supabase: VaultSupabaseClient;
  userId: string;
  documents: VaultDocument[];
  fetchAttachment: ShareAttachmentFetcher;
  fileIds?: readonly string[];
  expiresAt: Date;
  allowDownload: boolean;
  maxViews?: number | null;
  password?: string | null;
  siteUrl?: string;
  fetchImpl?: typeof fetch;
  onProgress?: (done: number, total: number) => void;
};

export type CreatedShareLink = {
  id: string;
  url: string;
  expiresAt: string;
  allowDownload: boolean;
  maxViews: number | null;
};

export async function createShareLink(input: CreateShareLinkInput): Promise<CreatedShareLink> {
  const fetchImpl = input.fetchImpl ?? fetch;
  const shareId = randomId();
  const token = generateShareToken();
  const shareKey = await generateShareKey();
  const { bundle, objects } = await createShareBundle({
    documents: input.documents,
    key: shareKey.key,
    fetchAttachment: input.fetchAttachment,
    fileIds: input.fileIds,
  });

  const bucket = input.supabase.storage.from(SHARE_BUCKET);
  const total = objects.length + 1;
  let done = 0;
  try {
    for (const object of objects) {
      const { error } = await bucket.upload(shareObjectPath(input.userId, shareId, object.id), object.data, {
        contentType: "application/octet-stream",
        upsert: false,
      });
      if (error) throw new ShareRequestError("upload_failed");
      input.onProgress?.(++done, total);
    }
    const { error } = await bucket.upload(
      shareBundlePath(input.userId, shareId),
      new Blob([JSON.stringify(bundle)], { type: "application/json" }),
      { contentType: "application/json", upsert: false },
    );
    if (error) throw new ShareRequestError("upload_failed");
    input.onProgress?.(++done, total);

    const created = (await postJson(fetchImpl, "/api/shares", {
      id: shareId,
      token,
      expiresAt: input.expiresAt.toISOString(),
      allowDownload: input.allowDownload,
      maxViews: input.maxViews ?? null,
      password: input.password ? input.password : null,
    })) as { id: string; expiresAt: string; allowDownload: boolean; maxViews: number | null };

    const siteUrl = input.siteUrl ?? window.location.origin;
    return {
      id: created.id,
      url: buildShareUrl(siteUrl, token, shareKey.encoded),
      expiresAt: created.expiresAt,
      allowDownload: created.allowDownload,
      maxViews: created.maxViews,
    };
  } catch (error) {
    await removeShareFolder(input.supabase, input.userId, shareId).catch(() => undefined);
    throw error instanceof ShareRequestError ? error : new ShareRequestError("unavailable");
  }
}

export async function revokeShareLink(shareId: string, fetchImpl: typeof fetch = fetch) {
  return (await postJson(fetchImpl, `/api/shares/${encodeURIComponent(shareId)}/revoke`)) as {
    id: string;
    revoked: true;
    contentRemoved: boolean;
  };
}

export type OwnerShareActivity = {
  id: number;
  action: "viewed" | "downloaded" | "denied_password" | "denied_expired" | "denied_revoked";
  device: string | null;
  at: string;
};

export type OwnerShare = {
  id: string;
  createdAt: string;
  expiresAt: string;
  revokedAt: string | null;
  allowDownload: boolean;
  maxViews: number | null;
  viewCount: number;
  hasPassword: boolean;
  activity: OwnerShareActivity[];
};

export async function fetchOwnerShares(fetchImpl: typeof fetch = fetch): Promise<OwnerShare[]> {
  let response: Response;
  try {
    response = await fetchImpl("/api/shares", { cache: "no-store", credentials: "same-origin" });
  } catch {
    throw new ShareRequestError("unavailable");
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new ShareRequestError(errorCodeOf(data, response.status));
  return (data as { shares: OwnerShare[] }).shares;
}
