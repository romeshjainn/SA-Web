import { beforeAll, describe, expect, it, vi } from "vitest";
import type { ShareAccessRecord } from "@/lib/sharing/decision";
import { hashShareToken } from "@/lib/sharing/token";
import { TOKEN } from "./fixtures";

vi.mock("server-only", () => ({}));

const { handleShareAccess } = await import("@/lib/sharing/server/access");
const { handleCreateShare, handleRevokeShare } = await import("@/lib/sharing/server/owner");
const { runCleanup } = await import("@/lib/sharing/server/cleanup");
const { hashSharePassword, verifySharePassword } = await import("@/lib/sharing/server/password");

type AccessStore = Parameters<typeof handleShareAccess>[1];

const NOW = new Date("2026-11-28T12:00:00.000Z");
const SALT = "s".repeat(32);
const OWNER = "11111111-1111-4111-8111-111111111111";
const CHROME = "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

let passwordHash = "";
let tokenHash = "";

beforeAll(async () => {
  passwordHash = await hashSharePassword("open sesame");
  tokenHash = await hashShareToken(TOKEN);
});

function fakeAccessStore(share: ShareAccessRecord | null, options: { limits?: Record<string, number>; viewOk?: boolean } = {}) {
  const counts = new Map<string, number>();
  const logs: { action: string; device: string }[] = [];
  const views: string[] = [];
  const lookups: string[] = [];
  const store: AccessStore = {
    async rateLimit(key, max) {
      const next = (counts.get(key) ?? 0) + 1;
      counts.set(key, next);
      const prefix = key.split(":").slice(0, 2).join(":");
      return next <= (options.limits?.[prefix] ?? max);
    },
    async findShare(hash) {
      lookups.push(hash);
      return hash === tokenHash ? share : null;
    },
    async loadContent() {
      return { bundle: { v: 1, iv: "aXY", ct: "Y3Q" }, files: [{ id: "f1", url: "https://storage.example/signed" }] };
    },
    async registerView(id) {
      views.push(id);
      return options.viewOk ?? true;
    },
    async logAccess(_id, action, device) {
      logs.push({ action, device });
    },
  };
  return { store, logs, views, counts, lookups };
}

function activeShare(overrides: Partial<ShareAccessRecord> = {}): ShareAccessRecord {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    user_id: OWNER,
    password_hash: null,
    expires_at: "2026-11-29T12:00:00.000Z",
    revoked_at: null,
    allow_download: true,
    max_views: null,
    view_count: 0,
    ...overrides,
  };
}

const access = (store: AccessStore, input: Partial<Parameters<typeof handleShareAccess>[0]> = {}) =>
  handleShareAccess({ token: TOKEN, intent: "view", ip: "203.0.113.9", userAgent: CHROME, now: NOW, ...input }, store, { ipSalt: SALT });

describe("handleShareAccess", () => {
  it("returns the encrypted bundle and signed URLs, counts the view and logs a coarse device", async () => {
    const fake = fakeAccessStore(activeShare());
    const result = await access(fake.store);
    expect(result.httpStatus).toBe(200);
    expect(result.body).toEqual({
      status: "ok",
      expiresAt: "2026-11-29T12:00:00.000Z",
      allowDownload: true,
      bundle: { v: 1, iv: "aXY", ct: "Y3Q" },
      files: [{ id: "f1", url: "https://storage.example/signed" }],
    });
    expect(JSON.stringify(result.body)).not.toContain(OWNER);
    expect(JSON.stringify(result.body)).not.toContain("22222222");
    expect(fake.views).toHaveLength(1);
    expect(fake.logs).toEqual([{ action: "viewed", device: "Chrome on Windows" }]);
    expect(fake.lookups).toEqual([tokenHash]);
    expect([...fake.counts.keys()].join(" ")).not.toContain(TOKEN);
    expect([...fake.counts.keys()].join(" ")).not.toContain("203.0.113.9");
  });

  it("returns not_found for unknown or malformed tokens", async () => {
    const fake = fakeAccessStore(null);
    expect((await access(fake.store)).body.status).toBe("not_found");
    expect((await access(fake.store, { token: "../../etc" })).httpStatus).toBe(404);
    expect(fake.logs).toEqual([]);
  });

  it("rate limits per IP before touching the token", async () => {
    const fake = fakeAccessStore(activeShare(), { limits: { "share:ip": 0 } });
    const result = await access(fake.store);
    expect(result).toEqual({ httpStatus: 429, body: { status: "rate_limited", retryAfter: 300 } });
    expect(fake.lookups).toEqual([]);
  });

  it("rate limits per token", async () => {
    const fake = fakeAccessStore(activeShare(), { limits: { "share:tok": 0 } });
    expect((await access(fake.store)).httpStatus).toBe(429);
    expect(fake.lookups).toEqual([]);
  });

  it("asks for a password without counting a view", async () => {
    const fake = fakeAccessStore(activeShare({ password_hash: passwordHash }));
    expect(await access(fake.store)).toEqual({ httpStatus: 401, body: { status: "password_required" } });
    expect(fake.views).toEqual([]);
    expect(fake.logs).toEqual([]);
  });

  it("logs wrong passwords and accepts the right one", async () => {
    const fake = fakeAccessStore(activeShare({ password_hash: passwordHash }));
    expect(await access(fake.store, { password: "open sesame!" })).toEqual({ httpStatus: 401, body: { status: "wrong_password" } });
    expect(fake.logs.map((log) => log.action)).toEqual(["denied_password"]);
    expect(fake.views).toEqual([]);
    expect((await access(fake.store, { password: "open sesame" })).body.status).toBe("ok");
    expect(fake.logs.map((log) => log.action)).toEqual(["denied_password", "viewed"]);
  });

  it("caps password attempts per token", async () => {
    const fake = fakeAccessStore(activeShare({ password_hash: passwordHash }), { limits: { "share:pw": 1 } });
    expect((await access(fake.store, { password: "wrong one" })).body.status).toBe("wrong_password");
    expect((await access(fake.store, { password: "open sesame" })).body.status).toBe("rate_limited");
  });

  it.each([
    ["revoked", activeShare({ revoked_at: "2026-11-28T11:00:00.000Z" }), 410, "denied_revoked"],
    ["expired", activeShare({ expires_at: "2026-11-28T11:59:59.000Z" }), 410, "denied_expired"],
    ["exhausted", activeShare({ max_views: 2, view_count: 2 }), 410, "denied_expired"],
  ])("denies %s shares and logs it", async (status, share, http, action) => {
    const fake = fakeAccessStore(share);
    expect(await access(fake.store)).toEqual({ httpStatus: http, body: { status } });
    expect(fake.logs.map((log) => log.action)).toEqual([action]);
    expect(fake.views).toEqual([]);
  });

  it("reports exhausted when the atomic view count loses a race", async () => {
    const fake = fakeAccessStore(activeShare({ max_views: 1 }), { viewOk: false });
    expect(await access(fake.store)).toEqual({ httpStatus: 410, body: { status: "exhausted" } });
    expect(fake.logs.map((log) => log.action)).toEqual(["denied_expired"]);
  });

  it("logs downloads only when allowed and never returns content for them", async () => {
    const allowed = fakeAccessStore(activeShare());
    expect(await access(allowed.store, { intent: "download" })).toEqual({ httpStatus: 200, body: { status: "downloaded" } });
    expect(allowed.logs.map((log) => log.action)).toEqual(["downloaded"]);
    expect(allowed.views).toEqual([]);

    const blocked = fakeAccessStore(activeShare({ allow_download: false }));
    expect(await access(blocked.store, { intent: "download" })).toEqual({
      httpStatus: 403,
      body: { status: "download_not_allowed" },
    });
    expect(blocked.logs).toEqual([]);
  });

  it("keeps working when the access log write fails", async () => {
    const fake = fakeAccessStore(activeShare());
    fake.store.logAccess = async () => {
      throw new Error("db down");
    };
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await access(fake.store)).body.status).toBe("ok");
    errors.mockRestore();
  });
});

describe("handleCreateShare", () => {
  const request = {
    id: "33333333-3333-4333-8333-333333333333",
    token: TOKEN,
    expiresAt: "2026-11-29T12:00:00.000Z",
    allowDownload: true,
    maxViews: 5,
    password: "open sesame",
  };

  function fakeCreateStore(options: { uploaded?: boolean; insert?: "ok" | "conflict"; allowed?: boolean } = {}) {
    const rows: unknown[] = [];
    return {
      rows,
      store: {
        rateLimit: async () => options.allowed ?? true,
        bundleUploaded: async () => options.uploaded ?? true,
        insertShare: async (row: unknown) => {
          rows.push(row);
          return options.insert ?? "ok";
        },
      },
    };
  }

  it("stores only hashes of the token and password", async () => {
    const fake = fakeCreateStore();
    const result = await handleCreateShare(request, OWNER, fake.store, NOW);
    expect(result).toEqual({
      httpStatus: 201,
      body: { id: request.id, expiresAt: "2026-11-29T12:00:00.000Z", allowDownload: true, maxViews: 5 },
    });
    const [row] = fake.rows as { token_hash: string; password_hash: string; user_id: string }[];
    expect(row.user_id).toBe(OWNER);
    expect(row.token_hash).toBe(tokenHash);
    expect(JSON.stringify(row)).not.toContain(TOKEN);
    expect(JSON.stringify(row)).not.toContain("open sesame");
    expect(await verifySharePassword("open sesame", row.password_hash)).toBe(true);
  });

  it("stores no password hash when none is set", async () => {
    const fake = fakeCreateStore();
    await handleCreateShare({ ...request, password: null }, OWNER, fake.store, NOW);
    expect(fake.rows[0]).toMatchObject({ password_hash: null });
  });

  it.each([
    ["invalid body", { ...request, token: "x" }, 400, "invalid_request"],
    ["expiry too soon", { ...request, expiresAt: "2026-11-28T12:30:00.000Z" }, 400, "invalid_expiry"],
    ["expiry too late", { ...request, expiresAt: "2027-03-01T12:00:00.000Z" }, 400, "invalid_expiry"],
  ])("rejects %s", async (_, body, status, error) => {
    const fake = fakeCreateStore();
    const result = await handleCreateShare(body, OWNER, fake.store, NOW);
    expect(result.httpStatus).toBe(status);
    expect(result.body.error).toBe(error);
    expect(fake.rows).toEqual([]);
  });

  it("requires the encrypted bundle to be uploaded first", async () => {
    const fake = fakeCreateStore({ uploaded: false });
    expect((await handleCreateShare(request, OWNER, fake.store, NOW)).body).toEqual({ error: "bundle_missing" });
    expect(fake.rows).toEqual([]);
  });

  it("rate limits creation and reports conflicts", async () => {
    expect((await handleCreateShare(request, OWNER, fakeCreateStore({ allowed: false }).store, NOW)).httpStatus).toBe(429);
    expect((await handleCreateShare(request, OWNER, fakeCreateStore({ insert: "conflict" }).store, NOW)).httpStatus).toBe(409);
  });
});

describe("handleRevokeShare", () => {
  const id = "44444444-4444-4444-8444-444444444444";

  it("revokes and removes content, idempotently", async () => {
    const removed: string[] = [];
    for (const outcome of ["revoked", "already_revoked"] as const) {
      const result = await handleRevokeShare(id, OWNER, {
        revoke: async () => outcome,
        removeContent: async (_user, shareId) => {
          removed.push(shareId);
        },
      });
      expect(result).toEqual({ httpStatus: 200, body: { id, revoked: true, contentRemoved: true } });
    }
    expect(removed).toEqual([id, id]);
  });

  it("returns 404 for unknown or invalid ids without touching storage", async () => {
    const removeContent = vi.fn();
    expect((await handleRevokeShare(id, OWNER, { revoke: async () => "not_found", removeContent })).httpStatus).toBe(404);
    expect((await handleRevokeShare("../x", OWNER, { revoke: async () => "revoked", removeContent })).httpStatus).toBe(404);
    expect(removeContent).not.toHaveBeenCalled();
  });

  it("still reports the revoke when storage removal fails", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const result = await handleRevokeShare(id, OWNER, {
      revoke: async () => "revoked",
      removeContent: async () => {
        throw new Error("storage down");
      },
    });
    errors.mockRestore();
    expect(result.body).toEqual({ id, revoked: true, contentRemoved: false });
  });
});

describe("runCleanup", () => {
  const baseStore = {
    recentlyEndedShares: async () => [],
    purgeShares: async () => [],
    removeContent: async () => 0,
    purgeRevisions: async () => 0,
    purgeRateLimits: async () => 0,
    purgeSecurityEvents: async () => 0,
  };

  it("sweeps orphans in batches until a short batch, and survives storage failures", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    let listed = 0;
    const full = Array.from({ length: 1000 }, (_, i) => ({ bucket_id: "attachments", name: `${OWNER}/f${i}` }));
    const report = await runCleanup(
      {
        ...baseStore,
        orphanObjects: async () => (++listed === 1 ? full : [{ bucket_id: "shares", name: `${OWNER}/s/bundle` }]),
        removeObjects: async (bucket, names) => {
          if (bucket === "shares") throw new Error("storage down");
          return names.length;
        },
      },
      NOW,
    );
    errors.mockRestore();
    expect(listed).toBe(2);
    expect(report.orphansRemoved).toBe(1000);
    expect(report.storageFailures).toBe(1);
  });

  it("keeps purging database rows when the orphan listing fails", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const report = await runCleanup(
      {
        ...baseStore,
        orphanObjects: async () => {
          throw new Error("db down");
        },
        removeObjects: async () => 0,
        purgeRevisions: async () => 2,
      },
      NOW,
    );
    errors.mockRestore();
    expect(report.storageFailures).toBe(1);
    expect(report.revisionsPurged).toBe(2);
  });

  it("removes ended share content, purges old rows and reports counts", async () => {
    const removed: string[] = [];
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const report = await runCleanup(
      {
        recentlyEndedShares: async (since, until) => {
          expect(until.getTime() - since.getTime()).toBe(3 * 86_400_000);
          return [
            { id: "a", user_id: OWNER },
            { id: "broken", user_id: OWNER },
          ];
        },
        purgeShares: async (grace) => {
          expect(grace).toBe("30 days");
          return [{ share_id: "old", user_id: OWNER }];
        },
        removeContent: async (_user, shareId) => {
          if (shareId === "broken") throw new Error("storage down");
          removed.push(shareId);
          return 2;
        },
        orphanObjects: async (grace, limit) => {
          expect(grace).toBe("2 days");
          expect(limit).toBe(1000);
          return [
            { bucket_id: "attachments", name: `${OWNER}/a1` },
            { bucket_id: "shares", name: `${OWNER}/s1/bundle` },
            { bucket_id: "attachments", name: `${OWNER}/a2` },
          ];
        },
        removeObjects: async (bucket, names) => {
          removed.push(`${bucket}:${names.join(",")}`);
          return names.length;
        },
        purgeRevisions: async () => 7,
        purgeRateLimits: async () => 3,
        purgeSecurityEvents: async () => 5,
      },
      NOW,
    );
    errors.mockRestore();
    expect(removed).toEqual(["a", "old", `attachments:${OWNER}/a1,${OWNER}/a2`, `shares:${OWNER}/s1/bundle`]);
    expect(report).toEqual({
      sharesEnded: 2,
      sharesPurged: 1,
      objectsRemoved: 4,
      storageFailures: 1,
      orphansRemoved: 3,
      revisionsPurged: 7,
      rateLimitsPurged: 3,
      securityEventsPurged: 5,
    });
  });
});
