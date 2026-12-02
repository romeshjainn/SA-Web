import { describe, expect, it } from "vitest";
import type { OwnerShare } from "@/lib/sharing/client";
import type { Share } from "@/lib/types";
import {
  compareViews,
  displayShareUrl,
  isUrgentAt,
  mergeShares,
  MISSING_GRACE_MS,
  pendingRevokes,
  remainingFractionAt,
  SERVER_LIST_LIMIT,
  shareStatsOf,
  terminalUpdates,
  toLocalIso,
} from "@/components/shared/share-sync";

const NOW = new Date(2026, 10, 28, 12, 0, 0).getTime();
const HOUR = 3_600_000;
const ID = "4d7c3a8e-2b1f-4f6a-9c0d-1e2f3a4b5c6d";
const OTHER = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

function local(overrides: Partial<Share> = {}, link: Partial<Share["link"]> = {}): Share {
  const id = overrides.id ?? ID;
  return {
    id,
    link: {
      id,
      url: "https://vault.example/s/TOKEN#k=SECRETKEY",
      createdAt: toLocalIso(NOW - 2 * HOUR),
      expiresAt: toLocalIso(NOW + 22 * HOUR),
      allowDownload: false,
      views: 0,
      recipient: "HR at Acme",
      ...link,
    },
    documentIds: ["doc-1"],
    status: "active",
    activity: [],
    ...overrides,
  };
}

function server(overrides: Partial<OwnerShare> = {}): OwnerShare {
  return {
    id: ID,
    createdAt: new Date(NOW - 2 * HOUR).toISOString(),
    expiresAt: new Date(NOW + 22 * HOUR).toISOString(),
    revokedAt: null,
    allowDownload: true,
    maxViews: null,
    viewCount: 3,
    hasPassword: true,
    activity: [
      { id: 2, action: "denied_password", device: "Safari on iOS", at: new Date(NOW - HOUR).toISOString() },
      { id: 1, action: "viewed", device: "Chrome on Windows", at: new Date(NOW - 1.5 * HOUR).toISOString() },
    ],
    ...overrides,
  };
}

const snapshot = (shares: OwnerShare[], fetchedAt = NOW) => ({ shares, fetchedAt });

describe("toLocalIso / displayShareUrl", () => {
  it("formats local wall-clock time without zone", () => {
    expect(toLocalIso(new Date(2026, 0, 5, 7, 8, 9))).toBe("2026-01-05T07:08:09");
  });

  it("round-trips through Date.parse as local time", () => {
    expect(Date.parse(toLocalIso(NOW))).toBe(NOW);
  });

  it("never displays the fragment key", () => {
    expect(displayShareUrl("https://vault.example/s/TOKEN#k=SECRETKEY")).toBe("vault.example/s/TOKEN");
    expect(displayShareUrl("")).toBe("");
  });
});

describe("mergeShares", () => {
  it("uses local state while the server has not answered", () => {
    const [view] = mergeShares([local()], null, NOW);
    expect(view.share.status).toBe("active");
    expect(view.meta.confirmed).toBe(false);
    expect(view.meta.serverActivity).toBeNull();
  });

  it("expires locally by the real clock when the server is unknown", () => {
    const [view] = mergeShares([local({}, { expiresAt: toLocalIso(NOW - 1000) })], null, NOW);
    expect(view.share.status).toBe("expired");
    expect(view.meta.confirmed).toBe(false);
  });

  it("takes status, views, permissions and activity from the server but keeps encrypted fields local", () => {
    const [view] = mergeShares([local()], snapshot([server()]), NOW);
    expect(view.share.status).toBe("active");
    expect(view.share.link.views).toBe(3);
    expect(view.share.link.allowDownload).toBe(true);
    expect(view.share.link.recipient).toBe("HR at Acme");
    expect(view.share.link.url).toContain("#k=");
    expect(view.share.documentIds).toEqual(["doc-1"]);
    expect(view.meta).toMatchObject({ confirmed: true, orphan: false, hasPassword: true, revokePending: false });
    expect(view.meta.serverActivity).toHaveLength(2);
    expect(view.share.activity.map((a) => a.action)).toEqual(["viewed", "created"]);
  });

  it("marks server-revoked links revoked with the server time", () => {
    const revokedAt = new Date(NOW - HOUR).toISOString();
    const [view] = mergeShares([local()], snapshot([server({ revokedAt })]), NOW);
    expect(view.share.status).toBe("revoked");
    expect(view.share.endedAt).toBe(toLocalIso(revokedAt));
  });

  it("marks server-expired links expired", () => {
    const expiresAt = new Date(NOW - 1000).toISOString();
    const [view] = mergeShares([local()], snapshot([server({ expiresAt })]), NOW);
    expect(view.share.status).toBe("expired");
    expect(view.meta.exhausted).toBe(false);
  });

  it("flags links whose view limit is used up", () => {
    const [view] = mergeShares([local()], snapshot([server({ maxViews: 3, viewCount: 3 })]), NOW);
    expect(view.share.status).toBe("expired");
    expect(view.meta.exhausted).toBe(true);
    expect(view.meta.maxViews).toBe(3);
  });

  it("keeps a locally revoked link active and pending until the server confirms", () => {
    const views = mergeShares([local({ status: "revoked", endedAt: toLocalIso(NOW) })], snapshot([server()]), NOW);
    expect(views[0].share.status).toBe("active");
    expect(views[0].meta.revokePending).toBe(true);
    expect(pendingRevokes(views)).toEqual([ID]);
  });

  it("does not flag pending when the server already revoked it", () => {
    const views = mergeShares(
      [local({ status: "revoked" })],
      snapshot([server({ revokedAt: new Date(NOW).toISOString() })]),
      NOW
    );
    expect(pendingRevokes(views)).toEqual([]);
  });

  it("lists server links that have no vault item as orphans with no url", () => {
    const [view] = mergeShares([], snapshot([server({ id: OTHER })]), NOW);
    expect(view.meta.orphan).toBe(true);
    expect(view.share.link.url).toBe("");
    expect(view.share.documentIds).toEqual([]);
    expect(view.share.link.recipient).toBeUndefined();
  });

  it("treats a vault link missing on the server as ended", () => {
    const [view] = mergeShares([local()], snapshot([]), NOW);
    expect(view.share.status).toBe("expired");
    expect(view.meta.confirmed).toBe(true);
  });

  it("keeps freshly created links active even if the last fetch predates them", () => {
    const fresh = local({}, { createdAt: toLocalIso(NOW - MISSING_GRACE_MS / 2) });
    const [view] = mergeShares([fresh], snapshot([]), NOW);
    expect(view.share.status).toBe("active");
    expect(view.meta.confirmed).toBe(false);
  });

  it("does not assume links older than a full server page are gone", () => {
    const page = Array.from({ length: SERVER_LIST_LIMIT }, (_, index) =>
      server({ id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`, createdAt: new Date(NOW - HOUR).toISOString() })
    );
    const old = local({}, { createdAt: toLocalIso(NOW - 10 * HOUR) });
    const view = mergeShares([old], snapshot(page), NOW).find((v) => v.share.id === ID)!;
    expect(view.share.status).toBe("active");
    expect(view.meta.confirmed).toBe(false);
  });
});

describe("terminalUpdates", () => {
  it("persists confirmed terminal status into the vault item", () => {
    const shares = [local()];
    const views = mergeShares(shares, snapshot([server({ revokedAt: new Date(NOW).toISOString(), viewCount: 4 })]), NOW);
    const [update] = terminalUpdates(shares, views);
    expect(update.status).toBe("revoked");
    expect(update.link.views).toBe(4);
    expect(update.link.url).toBe(shares[0].link.url);
    expect(update.link.recipient).toBe("HR at Acme");
  });

  it("does nothing for unconfirmed or already-terminal items", () => {
    const expired = [local({}, { expiresAt: toLocalIso(NOW - 1000) })];
    expect(terminalUpdates(expired, mergeShares(expired, null, NOW))).toEqual([]);
    const done = [local({ status: "revoked" })];
    expect(terminalUpdates(done, mergeShares(done, snapshot([server({ revokedAt: new Date(NOW).toISOString() })]), NOW))).toEqual([]);
  });

  it("is stable after applying the update", () => {
    const shares = [local()];
    const snap = snapshot([server({ expiresAt: new Date(NOW - 1000).toISOString() })]);
    const updated = terminalUpdates(shares, mergeShares(shares, snap, NOW));
    expect(terminalUpdates(updated, mergeShares(updated, snap, NOW))).toEqual([]);
  });
});

describe("time helpers and stats", () => {
  it("computes urgency and remaining time with the given clock", () => {
    const [soon] = mergeShares([local({}, { expiresAt: toLocalIso(NOW + HOUR) })], null, NOW);
    const [later] = mergeShares([local({ id: OTHER }, { id: OTHER, expiresAt: toLocalIso(NOW + 48 * HOUR) })], null, NOW);
    expect(isUrgentAt(soon, NOW)).toBe(true);
    expect(isUrgentAt(later, NOW)).toBe(false);
    const [fresh] = mergeShares([local({}, { createdAt: toLocalIso(NOW), expiresAt: toLocalIso(NOW + 23 * HOUR) })], null, NOW);
    expect(isUrgentAt(fresh, NOW)).toBe(false);
    expect(remainingFractionAt(soon.share.link, NOW)).toBeCloseTo(1 / 3);
    expect(shareStatsOf([soon, later], NOW)).toEqual({ active: 2, urgent: 1, views: 0 });
    expect([later, soon].sort(compareViews)[0]).toBe(soon);
  });

  it("sorts active links before ended ones", () => {
    const [ended] = mergeShares([local({}, { expiresAt: toLocalIso(NOW - HOUR) })], null, NOW);
    const [live] = mergeShares([local({ id: OTHER }, { id: OTHER })], null, NOW);
    expect([ended, live].sort(compareViews)[0]).toBe(live);
  });
});
