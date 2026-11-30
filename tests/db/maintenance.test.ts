import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, listMigrations, type TestDb } from "./harness";
import { envelope, hoursFromNow, kdf, randomUUID, sha256Hex, tokenHash } from "./fixtures";

const MAX_FILE = 26_214_400;

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
});

afterAll(async () => {
  await db.close();
});

async function insertAttachment(userId: string, size: number, id = randomUUID()) {
  await db.asUser(userId, (tx) =>
    tx.query(
      "insert into public.attachments (id, user_id, size_bytes, sha256, wrapped_key) values ($1, $2, $3, $4, $5)",
      [id, userId, size, sha256Hex(), envelope()],
    ),
  );
  return id;
}

async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  return db.asServiceRole(async (tx) => {
    const res = await tx.query<{ ok: boolean }>("select public.check_rate_limit($1, $2, $3) as ok", [
      key,
      max,
      windowSeconds,
    ]);
    return res.rows[0].ok;
  });
}

describe("migrations", () => {
  it("apply in order and are re-runnable for storage policies", async () => {
    expect(await listMigrations()).toEqual([...(await listMigrations())].sort());
    const tables = await db.pg.query<{ tablename: string; rowsecurity: boolean }>(
      "select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename",
    );
    expect(tables.rows.length).toBeGreaterThanOrEqual(8);
    for (const t of tables.rows) expect(t.rowsecurity, t.tablename).toBe(true);
  });
});

describe("attachment quota", () => {
  it("rejects files above the per-file limit", async () => {
    const userId = await db.createUser();
    await expect(insertAttachment(userId, MAX_FILE + 1)).rejects.toThrow(/attachments_size_bytes_check/);
    await expect(
      db.asUser(userId, (tx) =>
        tx.query(
          "insert into public.attachments (id, user_id, size_bytes, sha256, wrapped_key) values ($1, $2, 10, $3, $4)",
          [randomUUID(), userId, sha256Hex(), { v: 1, ct: "x" }],
        ),
      ),
    ).rejects.toThrow(/attachments_wrapped_key_check/);
  });

  it("enforces 1 GiB of live attachments per user", async () => {
    const userId = await db.createUser();
    const other = await db.createUser();
    const ids: string[] = [];
    for (let i = 0; i < 40; i++) ids.push(await insertAttachment(userId, MAX_FILE));
    const remaining = 1_073_741_824 - 40 * MAX_FILE;
    await insertAttachment(userId, remaining);
    await expect(insertAttachment(userId, 1)).rejects.toThrow(/VAULT_QUOTA_EXCEEDED/);

    await insertAttachment(other, MAX_FILE);

    await db.asUser(userId, (tx) => tx.query("update public.attachments set deleted = true where id = $1", [ids[0]]));
    await insertAttachment(userId, MAX_FILE);
    await expect(insertAttachment(userId, 1)).rejects.toThrow(/VAULT_QUOTA_EXCEEDED/);
  });

  it("assigns server seq and timestamps", async () => {
    const userId = await db.createUser();
    const id = await insertAttachment(userId, 10);
    const before = await db.pg.query<{ seq: string }>("select seq from public.attachments where id = $1", [id]);
    await db.asUser(userId, (tx) => tx.query("update public.attachments set item_id = 'doc-1' where id = $1", [id]));
    const after = await db.pg.query<{ seq: string }>("select seq from public.attachments where id = $1", [id]);
    expect(BigInt(after.rows[0].seq)).toBeGreaterThan(BigInt(before.rows[0].seq));
    await expect(
      db.asUser(userId, (tx) => tx.query("update public.attachments set size_bytes = 1 where id = $1", [id])),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("check_rate_limit", () => {
  it("allows up to max calls per window", async () => {
    const key = `share:${randomUUID()}`;
    expect(await rateLimit(key, 3, 60)).toBe(true);
    expect(await rateLimit(key, 3, 60)).toBe(true);
    expect(await rateLimit(key, 3, 60)).toBe(true);
    expect(await rateLimit(key, 3, 60)).toBe(false);
    expect(await rateLimit(key, 3, 60)).toBe(false);
    expect(await rateLimit(`share:${randomUUID()}`, 3, 60)).toBe(true);
  });

  it("resets after the window elapses", async () => {
    const key = `ip:${randomUUID()}`;
    expect(await rateLimit(key, 1, 60)).toBe(true);
    expect(await rateLimit(key, 1, 60)).toBe(false);
    await db.pg.query("update public.rate_limits set window_start = now() - interval '61 seconds' where key = $1", [key]);
    expect(await rateLimit(key, 1, 60)).toBe(true);
    expect(await rateLimit(key, 1, 60)).toBe(false);
  });

  it("rejects invalid arguments", async () => {
    await expect(rateLimit("", 1, 60)).rejects.toThrow(/VAULT_RATE_LIMIT_INVALID_KEY/);
    await expect(rateLimit("k", 0, 60)).rejects.toThrow(/VAULT_RATE_LIMIT_INVALID_ARGS/);
    await expect(rateLimit("k", 1, 0)).rejects.toThrow(/VAULT_RATE_LIMIT_INVALID_ARGS/);
  });
});

describe("shares", () => {
  async function createShare(userId: string, opts: { maxViews?: number; hours?: number } = {}) {
    const id = randomUUID();
    await db.asUser(userId, (tx) =>
      tx.query(
        "insert into public.shares (id, user_id, token_hash, expires_at, max_views) values ($1, $2, $3, $4, $5)",
        [id, userId, tokenHash(), hoursFromNow(opts.hours ?? 24), opts.maxViews ?? null],
      ),
    );
    return id;
  }

  async function registerView(id: string): Promise<boolean> {
    return db.asServiceRole(async (tx) => {
      const res = await tx.query<{ ok: boolean }>("select public.share_register_view($1) as ok", [id]);
      return res.rows[0].ok;
    });
  }

  it("rejects past or overly long expiry", async () => {
    const userId = await db.createUser();
    await expect(createShare(userId, { hours: -1 })).rejects.toThrow(/shares_expiry_check|VAULT_SHARE_EXPIRY_INVALID/);
    await expect(createShare(userId, { hours: 24 * 400 })).rejects.toThrow(/shares_expiry_check/);
  });

  it("ignores client-supplied counters on insert", async () => {
    const userId = await db.createUser();
    await expect(
      db.asUser(userId, (tx) =>
        tx.query("insert into public.shares (user_id, token_hash, expires_at, view_count) values ($1, $2, $3, 5)", [
          userId,
          tokenHash(),
          hoursFromNow(1),
        ]),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("counts views atomically up to max_views and stops after revoke", async () => {
    const userId = await db.createUser();
    const limited = await createShare(userId, { maxViews: 2 });
    expect(await registerView(limited)).toBe(true);
    expect(await registerView(limited)).toBe(true);
    expect(await registerView(limited)).toBe(false);

    const revocable = await createShare(userId);
    expect(await registerView(revocable)).toBe(true);
    await db.asUser(userId, (tx) => tx.query("update public.shares set revoked_at = now() where id = $1", [revocable]));
    expect(await registerView(revocable)).toBe(false);
    expect(await registerView(randomUUID())).toBe(false);
  });

  it("purges expired, revoked and exhausted shares and returns them for storage cleanup", async () => {
    const userId = await db.createUser();
    const active = await createShare(userId);
    const expired = await createShare(userId);
    const revoked = await createShare(userId);
    const exhausted = await createShare(userId, { maxViews: 1 });
    await db.pg.exec("alter table public.shares disable trigger shares_before_write");
    await db.pg.query(
      "update public.shares set created_at = now() - interval '2 days', expires_at = now() - interval '1 day' where id = $1",
      [expired],
    );
    await db.pg.exec("alter table public.shares enable trigger shares_before_write");
    await db.asUser(userId, (tx) => tx.query("update public.shares set revoked_at = now() where id = $1", [revoked]));
    expect(await registerView(exhausted)).toBe(true);
    await db.asServiceRole((tx) =>
      tx.query("insert into public.share_access_log (share_id, action) values ($1, 'viewed')", [exhausted]),
    );

    const purged = await db.asServiceRole(async (tx) => {
      const res = await tx.query<{ share_id: string; user_id: string }>(
        "select * from public.purge_expired_shares() where user_id = $1",
        [userId],
      );
      return res.rows;
    });
    expect(purged.map((r) => r.share_id).sort()).toEqual([expired, revoked, exhausted].sort());
    expect(purged.every((r) => r.user_id === userId)).toBe(true);

    const left = await db.pg.query<{ id: string }>("select id from public.shares where user_id = $1", [userId]);
    expect(left.rows.map((r) => r.id)).toEqual([active]);
    const logs = await db.pg.query<{ n: number }>("select count(*)::int as n from public.share_access_log where share_id = $1", [
      exhausted,
    ]);
    expect(logs.rows[0].n).toBe(0);
  });

  it("honours the grace period", async () => {
    const userId = await db.createUser();
    const revoked = await createShare(userId);
    await db.asUser(userId, (tx) => tx.query("update public.shares set revoked_at = now() where id = $1", [revoked]));
    const purged = await db.asServiceRole(async (tx) => {
      const res = await tx.query("select * from public.purge_expired_shares(interval '1 hour') where user_id = $1", [
        userId,
      ]);
      return res.rows;
    });
    expect(purged).toHaveLength(0);
  });
});

describe("revision and rate-limit purge", () => {
  it("deletes revisions older than the max age only", async () => {
    const userId = await db.createUser();
    const id = randomUUID();
    await db.asUser(userId, async (tx) => {
      await tx.query("select public.vault_upsert_item($1, 'notes', $2, 0)", [id, envelope()]);
      await tx.query("select public.vault_upsert_item($1, 'notes', $2, 1)", [id, envelope()]);
      await tx.query("select public.vault_upsert_item($1, 'notes', $2, 2)", [id, envelope()]);
    });
    await db.pg.query(
      "update public.vault_item_revisions set created_at = now() - interval '200 days' where item_id = $1 and revision = 1",
      [id],
    );
    const purged = await db.asServiceRole(async (tx) => {
      const res = await tx.query<{ n: string }>("select public.purge_old_revisions(interval '90 days') as n");
      return Number(res.rows[0].n);
    });
    expect(purged).toBeGreaterThanOrEqual(1);
    const left = await db.pg.query<{ revision: number }>(
      "select revision from public.vault_item_revisions where item_id = $1 order by revision",
      [id],
    );
    expect(left.rows).toEqual([{ revision: 2 }]);
    await expect(
      db.asServiceRole((tx) => tx.query("select public.purge_old_revisions(interval '1 hour')")),
    ).rejects.toThrow(/VAULT_PURGE_INVALID_AGE/);
  });

  it("deletes stale rate-limit windows", async () => {
    const key = `old:${randomUUID()}`;
    await rateLimit(key, 5, 60);
    await db.pg.query("update public.rate_limits set window_start = now() - interval '2 days' where key = $1", [key]);
    await db.asServiceRole((tx) => tx.query("select public.purge_rate_limits()"));
    const left = await db.pg.query("select 1 from public.rate_limits where key = $1", [key]);
    expect(left.rows).toHaveLength(0);
  });
});

describe("keyring", () => {
  it("validates kdf parameters and envelopes", async () => {
    const userId = await db.createUser();
    const weak = { ...kdf(), memoryKiB: 1024 };
    await expect(
      db.asUser(userId, (tx) =>
        tx.query("insert into public.vault_keyring (user_id, kdf, wrapped_key) values ($1, $2, $3)", [
          userId,
          weak,
          envelope(),
        ]),
      ),
    ).rejects.toThrow(/vault_keyring_kdf_check/);
    await expect(
      db.asUser(userId, (tx) =>
        tx.query("insert into public.vault_keyring (user_id, kdf, wrapped_key) values ($1, $2, $3)", [
          userId,
          kdf(),
          { iv: "x" },
        ]),
      ),
    ).rejects.toThrow(/vault_keyring_wrapped_key_check/);
  });

  it("supports upsert-style re-wrap by the owner and blocks key_version downgrade", async () => {
    const userId = await db.createUser();
    const sql =
      "insert into public.vault_keyring (user_id, kdf, wrapped_key, key_version) values ($1, $2, $3, $4) on conflict (user_id) do update set kdf = excluded.kdf, wrapped_key = excluded.wrapped_key, key_version = excluded.key_version";
    await db.asUser(userId, (tx) => tx.query(sql, [userId, kdf(), envelope(), 2]));
    const rewrapped = envelope();
    await db.asUser(userId, (tx) => tx.query(sql, [userId, kdf(), rewrapped, 2]));
    const row = await db.asUser(userId, async (tx) => {
      const res = await tx.query<{ wrapped_key: unknown }>("select wrapped_key from public.vault_keyring");
      return res.rows[0];
    });
    expect(row.wrapped_key).toEqual(rewrapped);
    await expect(db.asUser(userId, (tx) => tx.query(sql, [userId, kdf(), envelope(), 1]))).rejects.toThrow(
      /VAULT_KEY_VERSION_DOWNGRADE/,
    );
  });
});
