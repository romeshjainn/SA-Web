import type { OwnerShare, OwnerShareActivity } from "@/lib/sharing/client";
import type { Share, ShareActivity, ShareLink } from "@/lib/types";

export const URGENT_MS = 86_400_000;
export const CLOSING_MS = 2 * 3_600_000;
export const URGENT_FRACTION = 0.2;
export const MISSING_GRACE_MS = 120_000;
export const SERVER_LIST_LIMIT = 200;

export type ShareMeta = {
  confirmed: boolean;
  orphan: boolean;
  exhausted: boolean;
  revokePending: boolean;
  maxViews: number | null;
  hasPassword: boolean;
  serverActivity: OwnerShareActivity[] | null;
};

export type ShareView = { share: Share; meta: ShareMeta };

export type ServerSnapshot = { shares: OwnerShare[]; fetchedAt: number };

const pad = (value: number) => String(value).padStart(2, "0");

export function toLocalIso(input: string | number | Date): string {
  const date = input instanceof Date ? input : new Date(input);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes()
  )}:${pad(date.getSeconds())}`;
}

export function displayShareUrl(url: string) {
  return url.split("#")[0].replace(/^https?:\/\//, "");
}

const localTime = (value: string) => (Number.isNaN(Date.parse(value)) ? value : toLocalIso(value));
const instant = (value: string) => new Date(Date.parse(value)).toISOString();

export function normalizeShare(share: Share): Share {
  return {
    ...share,
    endedAt: share.endedAt ? localTime(share.endedAt) : undefined,
    link: { ...share.link, createdAt: localTime(share.link.createdAt), expiresAt: localTime(share.link.expiresAt) },
    activity: share.activity.map((item) => ({ ...item, at: localTime(item.at) })),
  };
}

function localMeta(): ShareMeta {
  return {
    confirmed: false,
    orphan: false,
    exhausted: false,
    revokePending: false,
    maxViews: null,
    hasPassword: false,
    serverActivity: null,
  };
}

function serverActivity(server: OwnerShare, createdAt: string): ShareActivity[] {
  const events: ShareActivity[] = [];
  for (const entry of server.activity) {
    if (entry.action !== "viewed" && entry.action !== "downloaded") continue;
    events.push({
      id: `${server.id}-${entry.id}`,
      linkId: server.id,
      action: entry.action,
      device: entry.device ?? undefined,
      at: toLocalIso(entry.at),
    });
  }
  events.push({ id: `${server.id}-created`, linkId: server.id, action: "created", at: createdAt });
  return events;
}

function resolveServer(local: Share | undefined, server: OwnerShare, now: number): ShareView {
  const createdAt = local?.link.createdAt ?? toLocalIso(server.createdAt);
  const expiresAtMs = Date.parse(server.expiresAt);
  const exhausted = server.maxViews !== null && server.viewCount >= server.maxViews;
  const lastView = server.activity.find((entry) => entry.action === "viewed");

  let status: Share["status"] = "active";
  let endedAt: string | undefined;
  let limitReached = false;
  if (server.revokedAt) {
    status = "revoked";
    endedAt = toLocalIso(server.revokedAt);
  } else if (expiresAtMs <= now) {
    status = "expired";
    endedAt = toLocalIso(server.expiresAt);
  } else if (exhausted) {
    status = "expired";
    limitReached = true;
    endedAt = toLocalIso(lastView?.at ?? now);
  }

  const link: ShareLink = {
    id: server.id,
    url: local?.link.url ?? "",
    createdAt,
    expiresAt: toLocalIso(server.expiresAt),
    allowDownload: server.allowDownload,
    views: server.viewCount,
    recipient: local?.link.recipient,
  };

  return {
    share: {
      id: server.id,
      link,
      documentIds: local?.documentIds ?? [],
      ...(local?.fileIds ? { fileIds: local.fileIds } : {}),
      status,
      endedAt,
      activity: serverActivity(server, createdAt),
    },
    meta: {
      confirmed: true,
      orphan: !local,
      exhausted: limitReached,
      revokePending: status === "active" && local?.status === "revoked",
      maxViews: server.maxViews,
      hasPassword: server.hasPassword,
      serverActivity: server.activity,
    },
  };
}

function isConfirmedMissing(local: Share, snapshot: ServerSnapshot) {
  const createdAt = Date.parse(local.link.createdAt);
  if (!(createdAt < snapshot.fetchedAt - MISSING_GRACE_MS)) return false;
  if (snapshot.shares.length < SERVER_LIST_LIMIT) return true;
  const oldest = Math.min(...snapshot.shares.map((share) => Date.parse(share.createdAt)));
  return createdAt > oldest;
}

export function mergeShares(local: Share[], snapshot: ServerSnapshot | null, now: number): ShareView[] {
  const serverById = new Map(snapshot?.shares.map((share) => [share.id, share]));
  const views: ShareView[] = [];

  for (const stored of local) {
    const share = normalizeShare(stored);
    const server = serverById.get(share.id);
    if (server) {
      views.push(resolveServer(share, server, now));
      serverById.delete(share.id);
      continue;
    }
    if (snapshot && isConfirmedMissing(share, snapshot)) {
      const status = share.status === "revoked" ? "revoked" : "expired";
      views.push({
        share: { ...share, status, endedAt: share.endedAt ?? share.link.expiresAt },
        meta: { ...localMeta(), confirmed: true },
      });
      continue;
    }
    const expired = share.status === "active" && Date.parse(share.link.expiresAt) <= now;
    views.push({
      share: expired ? { ...share, status: "expired", endedAt: share.link.expiresAt } : share,
      meta: localMeta(),
    });
  }

  for (const server of serverById.values()) views.push(resolveServer(undefined, server, now));
  return views;
}

export function terminalUpdates(local: Share[], views: ShareView[]): Share[] {
  const byId = new Map(views.map((view) => [view.share.id, view]));
  const updates: Share[] = [];
  for (const share of local) {
    const view = byId.get(share.id);
    if (!view || !view.meta.confirmed || share.status !== "active" || view.share.status === "active") continue;
    updates.push({
      ...share,
      status: view.share.status,
      endedAt: view.share.endedAt ? instant(view.share.endedAt) : undefined,
      link: { ...share.link, expiresAt: instant(view.share.link.expiresAt), views: view.share.link.views },
    });
  }
  return updates;
}

export function pendingRevokes(views: ShareView[]): string[] {
  return views.filter((view) => view.meta.revokePending).map((view) => view.share.id);
}

export function isUrgentAt(view: ShareView, now: number) {
  if (view.share.status !== "active") return false;
  const left = Date.parse(view.share.link.expiresAt) - now;
  return left < CLOSING_MS || (left < URGENT_MS && remainingFractionAt(view.share.link, now) < URGENT_FRACTION);
}

export function remainingFractionAt(link: ShareLink, now: number) {
  const total = Date.parse(link.expiresAt) - Date.parse(link.createdAt);
  if (total <= 0) return 0;
  return Math.min(1, Math.max(0, (Date.parse(link.expiresAt) - now) / total));
}

function endedAt(share: Share) {
  return share.endedAt ?? share.link.expiresAt;
}

export function compareViews(a: ShareView, b: ShareView) {
  const aLive = a.share.status === "active";
  const bLive = b.share.status === "active";
  if (aLive !== bLive) return aLive ? -1 : 1;
  if (aLive) return Date.parse(a.share.link.expiresAt) - Date.parse(b.share.link.expiresAt);
  return Date.parse(endedAt(b.share)) - Date.parse(endedAt(a.share));
}

export type ShareStatsSummary = { active: number; urgent: number; views: number };

export function shareStatsOf(views: ShareView[], now: number): ShareStatsSummary {
  const active = views.filter((view) => view.share.status === "active");
  return {
    active: active.length,
    urgent: active.filter((view) => isUrgentAt(view, now)).length,
    views: active.reduce((sum, view) => sum + view.share.link.views, 0),
  };
}
