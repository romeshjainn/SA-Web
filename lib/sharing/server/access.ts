import "server-only";
import { isEnvelope } from "@/lib/crypto/aead";
import type { Envelope } from "@/lib/crypto/types";
import type { ShareAccessAction } from "@/lib/supabase/database.types";
import { createLogger } from "@/lib/security/logger";
import {
  SHARE_BUCKET,
  SHARE_BUNDLE_OBJECT,
  SHARE_MAX_BUNDLE_BYTES,
  SHARE_RATE_LIMITS,
  SHARE_SIGNED_URL_TTL_SECONDS,
} from "../constants";
import { decideShareAccess, type ShareAccessIntent, type ShareAccessRecord } from "../decision";
import { coarseDevice } from "../device";
import type { ShareAccessResponse } from "../schemas";
import { listShareObjects, shareBundlePath, shareObjectPath, type VaultSupabaseClient } from "../storage";
import { hashShareToken, isShareToken } from "../token";
import { verifySharePassword } from "./password";
import { hashClientIp } from "./secrets";

const log = createLogger("shares.access");

export type ShareContent = { bundle: Envelope; files: { id: string; url: string }[] };

export type ShareAccessStore = {
  rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean>;
  findShare(tokenHash: string): Promise<ShareAccessRecord | null>;
  loadContent(share: ShareAccessRecord): Promise<ShareContent | null>;
  registerView(shareId: string): Promise<boolean>;
  logAccess(shareId: string, action: ShareAccessAction, device: string): Promise<void>;
};

export type ShareAccessInput = {
  token: string;
  password?: string;
  intent: ShareAccessIntent;
  ip: string;
  userAgent: string | null;
  now?: Date;
};

export type ShareAccessResult = { httpStatus: number; body: ShareAccessResponse };

const DENIAL_HTTP: Record<string, number> = {
  not_found: 404,
  revoked: 410,
  expired: 410,
  exhausted: 410,
  download_not_allowed: 403,
};

function result(httpStatus: number, body: ShareAccessResponse): ShareAccessResult {
  return { httpStatus, body };
}

const rateLimited = (windowSeconds: number) => result(429, { status: "rate_limited", retryAfter: windowSeconds });

export async function handleShareAccess(
  input: ShareAccessInput,
  store: ShareAccessStore,
  options: { ipSalt: string },
): Promise<ShareAccessResult> {
  const now = input.now ?? new Date();
  const ipKey = `share:ip:${hashClientIp(options.ipSalt, input.ip)}`;
  if (!(await store.rateLimit(ipKey, SHARE_RATE_LIMITS.ip.max, SHARE_RATE_LIMITS.ip.windowSeconds))) {
    return rateLimited(SHARE_RATE_LIMITS.ip.windowSeconds);
  }
  if (!isShareToken(input.token)) return result(404, { status: "not_found" });

  const tokenHash = await hashShareToken(input.token);
  if (!(await store.rateLimit(`share:tok:${tokenHash}`, SHARE_RATE_LIMITS.token.max, SHARE_RATE_LIMITS.token.windowSeconds))) {
    return rateLimited(SHARE_RATE_LIMITS.token.windowSeconds);
  }

  const share = await store.findShare(tokenHash);
  const password = input.password ?? "";
  const device = coarseDevice(input.userAgent);
  const decision = decideShareAccess({ share, now, intent: input.intent, passwordProvided: password.length > 0 });

  const record = async (action: ShareAccessAction) => {
    if (!share) return;
    try {
      await store.logAccess(share.id, action, device);
    } catch (error) {
      log.error("access log write failed", { error });
    }
  };

  if (decision.kind === "deny") {
    if (decision.log) await record(decision.log);
    return result(DENIAL_HTTP[decision.status], { status: decision.status });
  }
  if (decision.kind === "password_required") return result(401, { status: "password_required" });
  if (!share) return result(404, { status: "not_found" });

  if (decision.kind === "verify_password") {
    const allowed = await store.rateLimit(
      `share:pw:${tokenHash}`,
      SHARE_RATE_LIMITS.password.max,
      SHARE_RATE_LIMITS.password.windowSeconds,
    );
    if (!allowed) return rateLimited(SHARE_RATE_LIMITS.password.windowSeconds);
    const valid = await verifySharePassword(password, share.password_hash ?? "");
    if (!valid) {
      await record("denied_password");
      return result(401, { status: "wrong_password" });
    }
  }

  if (input.intent === "download") {
    await record("downloaded");
    return result(200, { status: "downloaded" });
  }

  const content = await store.loadContent(share);
  if (!content) return result(503, { status: "unavailable" });

  if (!(await store.registerView(share.id))) {
    await record("denied_expired");
    return result(410, { status: "exhausted" });
  }
  await record("viewed");

  return result(200, {
    status: "ok",
    expiresAt: new Date(share.expires_at).toISOString(),
    allowDownload: share.allow_download,
    bundle: content.bundle,
    files: content.files,
  });
}

export function createSupabaseAccessStore(admin: VaultSupabaseClient): ShareAccessStore {
  return {
    async rateLimit(key, max, windowSeconds) {
      const { data, error } = await admin.rpc("check_rate_limit", {
        p_key: key,
        p_max: max,
        p_window_seconds: windowSeconds,
      });
      if (error) throw new Error("Rate limit check failed.", { cause: error });
      return data === true;
    },

    async findShare(tokenHash) {
      const { data, error } = await admin
        .from("shares")
        .select("id, user_id, password_hash, expires_at, revoked_at, allow_download, max_views, view_count")
        .eq("token_hash", tokenHash)
        .maybeSingle();
      if (error) throw new Error("Share lookup failed.", { cause: error });
      return data;
    },

    async loadContent(share) {
      const bucket = admin.storage.from(SHARE_BUCKET);
      const { data: blob, error } = await bucket.download(shareBundlePath(share.user_id, share.id));
      if (error || !blob) {
        log.warn("share bundle missing", { shareId: share.id });
        return null;
      }
      if (blob.size > SHARE_MAX_BUNDLE_BYTES * 2) return null;
      let bundle: unknown;
      try {
        bundle = JSON.parse(await blob.text());
      } catch {
        return null;
      }
      if (!isEnvelope(bundle)) return null;

      const names = (await listShareObjects(admin, share.user_id, share.id)).filter((name) => name !== SHARE_BUNDLE_OBJECT);
      if (names.length === 0) return { bundle: { v: 1, iv: bundle.iv, ct: bundle.ct }, files: [] };

      const { data: signed, error: signError } = await bucket.createSignedUrls(
        names.map((name) => shareObjectPath(share.user_id, share.id, name)),
        SHARE_SIGNED_URL_TTL_SECONDS,
      );
      if (signError || !signed) {
        log.error("share signed url creation failed", { shareId: share.id, error: signError });
        return null;
      }
      const urls = new Map<string, string>();
      for (const entry of signed) {
        if (!entry.error && entry.path && entry.signedUrl) urls.set(entry.path, entry.signedUrl);
      }
      const files: { id: string; url: string }[] = [];
      for (const name of names) {
        const url = urls.get(shareObjectPath(share.user_id, share.id, name));
        if (!url) return null;
        files.push({ id: name, url });
      }
      return { bundle: { v: 1, iv: bundle.iv, ct: bundle.ct }, files };
    },

    async registerView(shareId) {
      const { data, error } = await admin.rpc("share_register_view", { p_share_id: shareId });
      if (error) throw new Error("View registration failed.", { cause: error });
      return data === true;
    },

    async logAccess(shareId, action, device) {
      const { error } = await admin.from("share_access_log").insert({ share_id: shareId, action, device });
      if (error) throw new Error("Access log insert failed.", { cause: error });
    },
  };
}
