import type { Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./harness";
import {
  envelope,
  hoursFromNow,
  kdf,
  PERMISSION_DENIED,
  randomUUID,
  RLS_VIOLATION,
  sha256Hex,
  tokenHash,
} from "./fixtures";

const REVOKED = /VAULT_SESSION_REVOKED/;

type Seeded = { userId: string; itemId: string; attachmentId: string; shareId: string; deviceId: string };

const OWNED_TABLES = [
  "vault_keyring",
  "vault_items",
  "vault_item_revisions",
  "attachments",
  "shares",
  "share_access_log",
  "devices",
  "security_events",
] as const;

const CLIENT_KINDS = [
  "master_password_changed",
  "recovery_used",
  "recovery_key_regenerated",
  "offline_enabled",
  "offline_disabled",
  "backup_exported",
  "backup_restored",
  "device_removed",
] as const;

const SERVER_KINDS = [
  "signed_in",
  "signed_out",
  "account_password_changed",
  "password_reset",
  "session_revoked",
  "other_sessions_revoked",
  "all_sessions_revoked",
] as const;

let db: TestDb;
let alice: Seeded;
let bob: Seeded;

async function seed(userId: string): Promise<Seeded> {
  const itemId = `item-${randomUUID()}`;
  const attachmentId = randomUUID();
  const shareId = randomUUID();
  const deviceId = randomUUID();
  await db.asUser(userId, async (tx) => {
    await tx.query(
      "insert into public.vault_keyring (user_id, kdf, wrapped_key, wrapped_key_recovery) values ($1, $2, $3, $4)",
      [userId, kdf(), envelope(), envelope()],
    );
    await tx.query("select public.vault_upsert_item($1, 'notes', $2, 0, false, now())", [itemId, envelope()]);
    await tx.query("select public.vault_upsert_item($1, 'notes', $2, 1, false, now())", [itemId, envelope()]);
    await tx.query(
      "insert into public.attachments (id, user_id, item_id, size_bytes, sha256, wrapped_key) values ($1, $2, $3, 64, $4, $5)",
      [attachmentId, userId, itemId, sha256Hex(), envelope()],
    );
    await tx.query("insert into public.shares (id, user_id, token_hash, expires_at) values ($1, $2, $3, $4)", [
      shareId,
      userId,
      tokenHash(),
      hoursFromNow(24),
    ]);
    await tx.query("insert into public.devices (id, user_id, label) values ($1, $2, 'Safari on iPhone')", [deviceId, userId]);
    await tx.query("insert into storage.objects (bucket_id, name, owner) values ('attachments', $1, $2)", [
      `${userId}/${attachmentId}`,
      userId,
    ]);
    await tx.query("insert into storage.objects (bucket_id, name, owner) values ('shares', $1, $2)", [
      `${userId}/${shareId}/bundle.json`,
      userId,
    ]);
    await tx.query("select public.record_security_event('backup_exported', 'Safari on iPhone')");
  });
  await db.asServiceRole(async (tx) => {
    await tx.query("insert into public.share_access_log (share_id, user_id, action) values ($1, $2, 'viewed')", [shareId, userId]);
    await tx.query("insert into public.security_events (user_id, kind, device) values ($1, 'signed_in', 'Safari on iPhone')", [
      userId,
    ]);
  });
  return { userId, itemId, attachmentId, shareId, deviceId };
}

async function count(tx: Transaction, sql: string, params: unknown[] = []): Promise<number> {
  const res = await tx.query<{ n: number }>(`select count(*)::int as n from (${sql}) q`, params);
  return res.rows[0].n;
}

async function scalar<T>(tx: Transaction, sql: string, params: unknown[] = []): Promise<T> {
  const res = await tx.query<{ v: T }>(sql, params);
  return res.rows[0].v;
}

async function revokedSession(userId: string, options?: Parameters<TestDb["createSession"]>[1]) {
  const sessionId = await db.createSession(userId, options);
  await db.pg.query("delete from auth.sessions where id = $1", [sessionId]);
  return sessionId;
}

async function sessionExists(sessionId: string): Promise<boolean> {
  const res = await db.pg.query<{ n: number }>("select count(*)::int as n from auth.sessions where id = $1", [sessionId]);
  return res.rows[0].n === 1;
}

beforeAll(async () => {
  db = await createTestDb();
  alice = await seed(await db.createUser());
  bob = await seed(await db.createUser());
});

afterAll(async () => {
  await db.close();
});

describe("vault_session_active", () => {
  const active = (userId: string, sessionId: string | null) =>
    db.asSession(userId, sessionId, (tx) => scalar<boolean>(tx, "select public.vault_session_active() as v"));

  it("is true for a live session of the caller", async () => {
    expect(await active(alice.userId, db.sessionOf(alice.userId))).toBe(true);
    const future = await db.createSession(alice.userId, { notAfter: hoursFromNow(1) });
    expect(await active(alice.userId, future)).toBe(true);
  });

  it("is false without a usable session claim", async () => {
    expect(await active(alice.userId, null)).toBe(false);
    expect(await active(alice.userId, "not-a-uuid")).toBe(false);
    expect(await active(alice.userId, randomUUID())).toBe(false);
  });

  it("is false for another user's session, a deleted session or an expired one", async () => {
    expect(await active(alice.userId, db.sessionOf(bob.userId))).toBe(false);
    expect(await active(alice.userId, await revokedSession(alice.userId))).toBe(false);
    const expired = await db.createSession(alice.userId, { notAfter: hoursFromNow(-1) });
    expect(await active(alice.userId, expired)).toBe(false);
  });

  it("does not expose auth.sessions to API roles", async () => {
    await expect(db.asUser(alice.userId, (tx) => tx.query("select * from auth.sessions"))).rejects.toThrow(PERMISSION_DENIED);
  });
});

describe("every owner policy requires a live session", () => {
  it("covers each authenticated policy in public and the Vault storage policies", async () => {
    const res = await db.pg.query<{ schemaname: string; tablename: string; policyname: string; qual: string | null; with_check: string | null }>(
      `select schemaname, tablename, policyname, qual, with_check
       from pg_policies
       where 'authenticated' = any (roles)
         and (schemaname = 'public' or (schemaname = 'storage' and policyname like 'vault\\_%'))`,
    );
    expect(res.rows.length).toBeGreaterThanOrEqual(29);
    for (const row of res.rows) {
      const label = `${row.schemaname}.${row.tablename}.${row.policyname}`;
      if (row.qual !== null) expect(row.qual, label).toContain("vault_session_active");
      if (row.with_check !== null) expect(row.with_check, label).toContain("vault_session_active");
    }
    const tables = new Set(res.rows.filter((r) => r.schemaname === "public").map((r) => r.tablename));
    for (const table of OWNED_TABLES) expect(tables.has(table), table).toBe(true);
  });
});

describe("a revoked or expired session's access token is rejected", () => {
  let revoked: string;
  let expired: string;
  const asRevoked = <T>(fn: (tx: Transaction) => Promise<T>) => db.asSession(alice.userId, revoked, fn);

  beforeAll(async () => {
    revoked = await revokedSession(alice.userId);
    expired = await db.createSession(alice.userId, { notAfter: hoursFromNow(-1) });
  });

  it.each(OWNED_TABLES)("sees no rows in %s", async (table) => {
    expect(await db.asUser(alice.userId, (tx) => count(tx, `select 1 from public.${table}`))).toBeGreaterThan(0);
    expect(await asRevoked((tx) => count(tx, `select 1 from public.${table}`))).toBe(0);
    expect(await db.asSession(alice.userId, expired, (tx) => count(tx, `select 1 from public.${table}`))).toBe(0);
  });

  it("sees no storage objects in either bucket", async () => {
    expect(await db.asUser(alice.userId, (tx) => count(tx, "select 1 from storage.objects"))).toBe(2);
    expect(await asRevoked((tx) => count(tx, "select 1 from storage.objects"))).toBe(0);
  });

  it("cannot insert into any owner table or bucket", async () => {
    const carol = await db.createUser();
    const dead = await revokedSession(carol);
    const attempts: Array<[string, unknown[]]> = [
      ["insert into public.vault_keyring (user_id, kdf, wrapped_key) values ($1, $2, $3)", [carol, kdf(), envelope()]],
      ["insert into public.vault_items (user_id, id, collection, envelope) values ($1, 'x', 'notes', $2)", [carol, envelope()]],
      [
        "insert into public.attachments (id, user_id, size_bytes, sha256, wrapped_key) values ($1, $2, 10, $3, $4)",
        [randomUUID(), carol, sha256Hex(), envelope()],
      ],
      ["insert into public.shares (user_id, token_hash, expires_at) values ($1, $2, $3)", [carol, tokenHash(), hoursFromNow(1)]],
      ["insert into public.devices (user_id, label) values ($1, 'Laptop')", [carol]],
      ["insert into storage.objects (bucket_id, name) values ('attachments', $1)", [`${carol}/${randomUUID()}`]],
      ["insert into storage.objects (bucket_id, name) values ('shares', $1)", [`${carol}/${randomUUID()}/bundle.json`]],
    ];
    for (const [sql, params] of attempts) {
      await expect(db.asSession(carol, dead, (tx) => tx.query(sql, params)), sql).rejects.toThrow(RLS_VIOLATION);
      await db.asUser(carol, (tx) => tx.query(sql, params));
    }
  });

  it("cannot update or delete anything", async () => {
    await asRevoked(async (tx) => {
      const updates = [
        ["update public.vault_keyring set wrapped_key = $1", [envelope()]],
        ["update public.vault_items set deleted = true", []],
        ["update public.attachments set deleted = true", []],
        ["update public.shares set revoked_at = now()", []],
        ["update public.devices set label = 'stolen'", []],
        ["update storage.objects set metadata = '{}'", []],
      ] as const;
      for (const [sql, params] of updates) expect((await tx.query(sql, [...params])).affectedRows, sql).toBe(0);
      for (const sql of [
        "delete from public.attachments",
        "delete from public.shares",
        "delete from public.devices",
        "delete from storage.objects",
      ]) {
        expect((await tx.query(sql)).affectedRows, sql).toBe(0);
      }
    });
    await db.asUser(alice.userId, async (tx) => {
      expect(await count(tx, "select 1 from public.shares where id = $1 and revoked_at is null", [alice.shareId])).toBe(1);
      expect(await count(tx, "select 1 from storage.objects")).toBe(2);
    });
  });

  it.each([
    ["select public.vault_upsert_item('x-revoked', 'notes', $1, 0, false, now())", true],
    ["select * from public.list_my_sessions()", false],
    ["select public.revoke_my_session($1)", true],
    ["select public.revoke_my_other_sessions()", false],
    ["select public.revoke_all_my_sessions()", false],
    ["select public.record_security_event('offline_enabled', 'Chrome on macOS')", false],
  ])("RPC is refused: %s", async (sql, takesParam) => {
    const params = takesParam ? [sql.includes("upsert") ? envelope() : db.sessionOf(alice.userId)] : [];
    await expect(asRevoked((tx) => tx.query(sql, params))).rejects.toThrow(REVOKED);
    await expect(db.asSession(alice.userId, expired, (tx) => tx.query(sql, params))).rejects.toThrow(REVOKED);
    expect(await sessionExists(db.sessionOf(alice.userId))).toBe(true);
  });

  it("keeps service_role access working", async () => {
    await db.asServiceRole(async (tx) => {
      for (const table of OWNED_TABLES) {
        expect(await count(tx, `select 1 from public.${table} where user_id = $1`, [alice.userId]), table).toBeGreaterThan(0);
      }
      expect(await count(tx, "select 1 from storage.objects where name like $1", [`${alice.userId}/%`])).toBe(2);
      expect((await tx.query("update public.devices set label = 'Renamed by admin' where id = $1", [alice.deviceId])).affectedRows).toBe(1);
    });
  });
});

describe("session RPCs", () => {
  type SessionRow = {
    id: string;
    created_at: Date;
    last_active_at: Date;
    user_agent: string | null;
    ip: string | null;
    not_after: Date | null;
    is_current: boolean;
  };
  const list = (userId: string, sessionId = db.sessionOf(userId)) =>
    db.asSession(userId, sessionId, async (tx) => (await tx.query<SessionRow>("select * from public.list_my_sessions()")).rows);

  it("lists only the caller's live sessions with masked network details", async () => {
    const userId = await db.createUser();
    const longUa = `Mozilla/5.0 ${"x".repeat(400)}`;
    const v4 = await db.createSession(userId, { ip: "203.0.113.7", userAgent: longUa, refreshedAt: "2026-01-02 03:04:05" });
    const v6 = await db.createSession(userId, { ip: "2001:db8:abcd:12::1", notAfter: hoursFromNow(5) });
    const mapped = await db.createSession(userId, { ip: "::ffff:198.51.100.9" });
    await db.createSession(userId, { notAfter: hoursFromNow(-1) });
    await db.createSession(bob.userId, { ip: "192.0.2.1" });

    const rows = await list(userId);
    expect(rows.map((r) => r.id).sort()).toEqual([db.sessionOf(userId), v4, v6, mapped].sort());
    expect(rows[0]).toMatchObject({ id: db.sessionOf(userId), is_current: true, ip: null, user_agent: null });
    expect(rows.filter((r) => r.is_current)).toHaveLength(1);

    const byId = new Map(rows.map((r) => [r.id, r]));
    expect(byId.get(v4)).toMatchObject({ ip: "203.0.113.x", is_current: false, not_after: null });
    expect(byId.get(v4)?.user_agent).toHaveLength(256);
    expect(byId.get(v4)?.last_active_at.toISOString()).toBe("2026-01-02T03:04:05.000Z");
    expect(byId.get(v6)?.ip).toBe("2001:db8:abcd::/48");
    expect(byId.get(v6)?.not_after).toBeInstanceOf(Date);
    expect(byId.get(mapped)?.ip).toBe("198.51.100.x");
    for (const row of rows) expect(row.last_active_at).toBeInstanceOf(Date);
  });

  it("revoke_my_session only touches the caller's own sessions", async () => {
    const target = await db.createSession(alice.userId);
    const stolen = await db.asUser(bob.userId, (tx) => scalar<boolean>(tx, "select public.revoke_my_session($1) as v", [target]));
    expect(stolen).toBe(false);
    expect(await sessionExists(target)).toBe(true);

    const own = await db.asUser(alice.userId, (tx) => scalar<boolean>(tx, "select public.revoke_my_session($1) as v", [target]));
    expect(own).toBe(true);
    expect(await sessionExists(target)).toBe(false);
    const tokens = await db.pg.query<{ n: number }>("select count(*)::int as n from auth.refresh_tokens where session_id = $1", [target]);
    expect(tokens.rows[0].n).toBe(0);

    await db.asUser(alice.userId, async (tx) => {
      expect(await scalar<boolean>(tx, "select public.revoke_my_session($1) as v", [target])).toBe(false);
      expect(await scalar<boolean>(tx, "select public.revoke_my_session(null) as v")).toBe(false);
      const events = await tx.query<{ kind: string; session_id: string }>(
        "select kind, session_id from public.security_events where kind = 'session_revoked'",
      );
      expect(events.rows).toEqual([{ kind: "session_revoked", session_id: target }]);
    });
    await expect(db.asSession(alice.userId, target, (tx) => tx.query("select * from public.vault_items"))).resolves.toMatchObject({
      rows: [],
    });
  });

  it("revoke_my_other_sessions keeps the current session and other users' sessions", async () => {
    const userId = await db.createUser();
    const others = [await db.createSession(userId), await db.createSession(userId)];
    const bobSessions = (await list(bob.userId)).length;

    const revoked = await db.asUser(userId, (tx) => scalar<number>(tx, "select public.revoke_my_other_sessions() as v"));
    expect(revoked).toBe(2);
    for (const id of others) expect(await sessionExists(id)).toBe(false);
    expect((await list(userId)).map((r) => r.id)).toEqual([db.sessionOf(userId)]);
    expect((await list(bob.userId)).length).toBe(bobSessions);
    expect(await db.asUser(userId, (tx) => scalar<number>(tx, "select public.revoke_my_other_sessions() as v"))).toBe(0);

    const kinds = await db.asUser(userId, async (tx) =>
      (await tx.query<{ kind: string; session_id: string }>("select kind, session_id from public.security_events order by id")).rows,
    );
    expect(kinds).toEqual([
      { kind: "other_sessions_revoked", session_id: db.sessionOf(userId) },
      { kind: "other_sessions_revoked", session_id: db.sessionOf(userId) },
    ]);
  });

  it("revoke_all_my_sessions signs out everywhere including the caller", async () => {
    const userId = await db.createUser();
    const second = await db.createSession(userId);
    const revoked = await db.asUser(userId, (tx) => scalar<number>(tx, "select public.revoke_all_my_sessions() as v"));
    expect(revoked).toBe(2);
    expect(await sessionExists(db.sessionOf(userId))).toBe(false);
    expect(await sessionExists(second)).toBe(false);
    expect(await sessionExists(db.sessionOf(bob.userId))).toBe(true);
    await expect(db.asUser(userId, (tx) => tx.query("select * from public.list_my_sessions()"))).rejects.toThrow(REVOKED);
    const events = await db.pg.query<{ kind: string }>("select kind from public.security_events where user_id = $1", [userId]);
    expect(events.rows).toEqual([{ kind: "all_sessions_revoked" }]);
  });

  it("revoking a session drops trust from devices bound to it", async () => {
    const userId = await db.createUser();
    const laptop = await db.createSession(userId);
    const deviceId = randomUUID();
    await db.asSession(userId, laptop, (tx) =>
      tx.query("insert into public.devices (id, user_id, label, trusted) values ($1, $2, 'Laptop', true)", [deviceId, userId]),
    );
    await db.asUser(userId, (tx) => tx.query("select public.revoke_my_session($1)", [laptop]));
    const res = await db.pg.query<{ trusted: boolean; revoked_at: Date | null }>(
      "select trusted, revoked_at from public.devices where id = $1",
      [deviceId],
    );
    expect(res.rows).toEqual([{ trusted: false, revoked_at: null }]);
  });

  it.each([
    "select * from public.list_my_sessions()",
    "select public.revoke_my_session(gen_random_uuid())",
    "select public.revoke_my_other_sessions()",
    "select public.revoke_all_my_sessions()",
    "select public.record_security_event('offline_enabled')",
    "select public.vault_session_active()",
    "select public.vault_request_session_id()",
    "select public.purge_security_events()",
  ])("anon cannot execute %s", async (sql) => {
    await expect(db.asAnon((tx) => tx.query(sql))).rejects.toThrow(PERMISSION_DENIED);
  });

  it.each([
    "select * from public.list_my_sessions()",
    "select public.revoke_my_session(gen_random_uuid())",
    "select public.revoke_my_other_sessions()",
    "select public.revoke_all_my_sessions()",
    "select public.record_security_event('offline_enabled')",
  ])("service_role is not granted %s", async (sql) => {
    await expect(db.asServiceRole((tx) => tx.query(sql))).rejects.toThrow(PERMISSION_DENIED);
  });
});

describe("vault security epoch", () => {
  const epoch = (userId: string) =>
    db.asUser(userId, (tx) => scalar<number>(tx, "select unlock_epoch as v from public.vault_keyring where user_id = $1", [userId]));

  it("starts at 1 and bumps on every wrapped key change only", async () => {
    const userId = await db.createUser();
    const wrapped = envelope();
    await db.asUser(userId, (tx) =>
      tx.query("insert into public.vault_keyring (user_id, kdf, wrapped_key, wrapped_key_recovery) values ($1, $2, $3, $4)", [
        userId,
        kdf(),
        wrapped,
        envelope(),
      ]),
    );
    expect(await epoch(userId)).toBe(1);

    const update = (sql: string, params: unknown[]) => db.asUser(userId, (tx) => tx.query(sql, [...params, userId]));
    await update("update public.vault_keyring set wrapped_key = $1 where user_id = $2", [wrapped]);
    expect(await epoch(userId)).toBe(1);

    await update("update public.vault_keyring set kdf = $1, wrapped_key = $2 where user_id = $3", [kdf(), envelope()]);
    expect(await epoch(userId)).toBe(2);
    await update("update public.vault_keyring set wrapped_key_recovery = $1 where user_id = $2", [envelope()]);
    expect(await epoch(userId)).toBe(3);
    await update("update public.vault_keyring set wrapped_key_recovery = null where user_id = $1", []);
    expect(await epoch(userId)).toBe(4);
    await update("update public.vault_keyring set key_version = 2 where user_id = $1", []);
    expect(await epoch(userId)).toBe(4);

    await db.asUser(userId, (tx) =>
      tx.query(
        `insert into public.vault_keyring (user_id, kdf, wrapped_key) values ($1, $2, $3)
         on conflict (user_id) do update set wrapped_key = excluded.wrapped_key`,
        [userId, kdf(), envelope()],
      ),
    );
    expect(await epoch(userId)).toBe(5);
  });

  it("is server-owned", async () => {
    await expect(
      db.asUser(alice.userId, (tx) => tx.query("update public.vault_keyring set unlock_epoch = 1 where user_id = $1", [alice.userId])),
    ).rejects.toThrow(PERMISSION_DENIED);
    const carol = await db.createUser();
    await expect(
      db.asUser(carol, (tx) =>
        tx.query("insert into public.vault_keyring (user_id, kdf, wrapped_key, unlock_epoch) values ($1, $2, $3, 9)", [
          carol,
          kdf(),
          envelope(),
        ]),
      ),
    ).rejects.toThrow(PERMISSION_DENIED);
    const before = await epoch(alice.userId);
    await db.asServiceRole((tx) => tx.query("update public.vault_keyring set unlock_epoch = 1000 where user_id = $1", [alice.userId]));
    expect(await epoch(alice.userId)).toBe(before);
  });

  it("is invisible to other users", async () => {
    expect(
      await db.asUser(bob.userId, (tx) => count(tx, "select unlock_epoch from public.vault_keyring where user_id = $1", [alice.userId])),
    ).toBe(0);
  });
});

describe("security events", () => {
  it.each(CLIENT_KINDS)("authenticated may record %s", async (kind) => {
    const userId = await db.createUser();
    const ok = await db.asUser(userId, (tx) =>
      scalar<boolean>(tx, "select public.record_security_event($1, $2) as v", [kind, "  Firefox\non Linux  "]),
    );
    expect(ok).toBe(true);
    const rows = await db.asUser(userId, async (tx) =>
      (
        await tx.query<{ kind: string; device: string; session_id: string; approx_location: string | null }>(
          "select kind, device, session_id, approx_location from public.security_events",
        )
      ).rows,
    );
    expect(rows).toEqual([{ kind, device: "Firefox on Linux", session_id: db.sessionOf(userId), approx_location: null }]);
  });

  it.each([...SERVER_KINDS, "made_up", null])("authenticated may not record %s", async (kind) => {
    await expect(
      db.asUser(alice.userId, (tx) => tx.query("select public.record_security_event($1, 'Chrome on Windows')", [kind])),
    ).rejects.toThrow(/VAULT_EVENT_KIND_INVALID/);
  });

  it("truncates the device label and stores null for blank input", async () => {
    const userId = await db.createUser();
    await db.asUser(userId, async (tx) => {
      await tx.query("select public.record_security_event('offline_enabled', $1)", ["d".repeat(200)]);
      await tx.query("select public.record_security_event('offline_disabled', '   ')");
    });
    const res = await db.pg.query<{ device: string | null }>("select device from public.security_events where user_id = $1 order by id", [userId]);
    expect(res.rows.map((r) => r.device)).toEqual(["d".repeat(64), null]);
  });

  it("rate limits client events per user", async () => {
    const userId = await db.createUser();
    const results = await db.asUser(userId, async (tx) => {
      const out: boolean[] = [];
      for (let i = 0; i < 21; i++) out.push(await scalar<boolean>(tx, "select public.record_security_event('backup_exported') as v"));
      return out;
    });
    expect(results.slice(0, 20).every(Boolean)).toBe(true);
    expect(results[20]).toBe(false);
    expect(await db.asUser(bob.userId, (tx) => scalar<boolean>(tx, "select public.record_security_event('backup_exported') as v"))).toBe(true);
  });

  it("cannot be written, edited or deleted directly by clients", async () => {
    await expect(
      db.asUser(alice.userId, (tx) => tx.query("insert into public.security_events (user_id, kind) values ($1, 'signed_in')", [alice.userId])),
    ).rejects.toThrow(PERMISSION_DENIED);
    await expect(db.asUser(alice.userId, (tx) => tx.query("update public.security_events set device = 'x'"))).rejects.toThrow(
      PERMISSION_DENIED,
    );
    await expect(db.asUser(alice.userId, (tx) => tx.query("delete from public.security_events"))).rejects.toThrow(PERMISSION_DENIED);
    await expect(db.asAnon((tx) => tx.query("select 1 from public.security_events"))).rejects.toThrow(PERMISSION_DENIED);
  });

  it("are visible only to their owner", async () => {
    await db.asUser(bob.userId, async (tx) => {
      expect(await count(tx, "select 1 from public.security_events where user_id = $1", [alice.userId])).toBe(0);
      expect(await count(tx, "select 1 from public.security_events")).toBeGreaterThan(0);
    });
  });

  it("service_role records any kind with a coarse location and a server timestamp", async () => {
    const userId = await db.createUser();
    await db.asServiceRole(async (tx) => {
      for (const kind of [...SERVER_KINDS, ...CLIENT_KINDS]) {
        await tx.query(
          "insert into public.security_events (user_id, kind, device, approx_location, at) values ($1, $2, 'Chrome on Android', 'Mumbai, IN', '2001-01-01')",
          [userId, kind],
        );
      }
    });
    await expect(
      db.asServiceRole((tx) => tx.query("insert into public.security_events (user_id, kind) values ($1, 'hacked')", [userId])),
    ).rejects.toThrow(/security_events_kind_check/);
    const res = await db.pg.query<{ n: number; recent: boolean }>(
      "select count(*)::int as n, bool_and(at > now() - interval '1 minute') as recent from public.security_events where user_id = $1",
      [userId],
    );
    expect(res.rows[0]).toEqual({ n: SERVER_KINDS.length + CLIENT_KINDS.length, recent: true });
  });

  it("enforces device and location bounds", async () => {
    for (const [device, location, constraint] of [
      ["x".repeat(65), null, "security_events_device_check"],
      ["", null, "security_events_device_check"],
      ["Chrome\u0007", null, "security_events_device_check"],
      [null, "y".repeat(81), "security_events_approx_location_check"],
    ] as const) {
      await expect(
        db.asServiceRole((tx) =>
          tx.query("insert into public.security_events (user_id, kind, device, approx_location) values ($1, 'signed_in', $2, $3)", [
            alice.userId,
            device,
            location,
          ]),
        ),
      ).rejects.toThrow(new RegExp(constraint));
    }
  });

  it("are purged after 180 days by the service role only", async () => {
    const userId = await db.createUser();
    await db.asServiceRole(async (tx) => {
      for (let i = 0; i < 3; i++) await tx.query("insert into public.security_events (user_id, kind) values ($1, 'signed_in')", [userId]);
    });
    const ids = (await db.pg.query<{ id: number }>("select id from public.security_events where user_id = $1 order by id", [userId])).rows.map(
      (r) => r.id,
    );
    await db.pg.query("update public.security_events set at = now() - interval '181 days' where id = $1", [ids[0]]);
    await db.pg.query("update public.security_events set at = now() - interval '179 days' where id = $1", [ids[1]]);

    await expect(db.asUser(userId, (tx) => tx.query("select public.purge_security_events()"))).rejects.toThrow(PERMISSION_DENIED);
    await expect(
      db.asServiceRole((tx) => tx.query("select public.purge_security_events(interval '1 hour')")),
    ).rejects.toThrow(/VAULT_PURGE_INVALID_AGE/);

    const purged = await db.asServiceRole((tx) => scalar<number>(tx, "select public.purge_security_events() as v"));
    expect(Number(purged)).toBeGreaterThanOrEqual(1);
    const left = await db.pg.query<{ id: number }>("select id from public.security_events where user_id = $1 order by id", [userId]);
    expect(left.rows.map((r) => r.id)).toEqual([ids[1], ids[2]]);
  });

  it("cascade with the account", async () => {
    const doomed = await seed(await db.createUser());
    await db.pg.query("delete from auth.users where id = $1", [doomed.userId]);
    const res = await db.pg.query<{ n: number }>("select count(*)::int as n from public.security_events where user_id = $1", [doomed.userId]);
    expect(res.rows[0].n).toBe(0);
  });
});

describe("device trust and revocation", () => {
  type DeviceRow = { trusted: boolean; session_id: string | null; revoked_at: Date | null };
  const device = async (id: string) =>
    (await db.pg.query<DeviceRow>("select trusted, session_id, revoked_at from public.devices where id = $1", [id])).rows[0];

  it("binds new rows to the inserting session and keeps binding server-owned", async () => {
    const userId = await db.createUser();
    const id = randomUUID();
    await db.asUser(userId, (tx) =>
      tx.query("insert into public.devices (id, user_id, label, trusted) values ($1, $2, 'Phone', true)", [id, userId]),
    );
    expect(await device(id)).toEqual({ trusted: true, session_id: db.sessionOf(userId), revoked_at: null });
    for (const column of ["session_id", "revoked_at"]) {
      await expect(
        db.asUser(userId, (tx) =>
          tx.query(`insert into public.devices (user_id, label, ${column}) values ($1, 'Evil', $2)`, [
            userId,
            column === "session_id" ? randomUUID() : new Date().toISOString(),
          ]),
        ),
      ).rejects.toThrow(PERMISSION_DENIED);
    }
  });

  it("only the bound session can mark a device trusted; any session can untrust it", async () => {
    const userId = await db.createUser();
    const other = await db.createSession(userId);
    const id = randomUUID();
    await db.asUser(userId, (tx) => tx.query("insert into public.devices (id, user_id, label) values ($1, $2, 'Laptop')", [id, userId]));

    await expect(
      db.asSession(userId, other, (tx) => tx.query("update public.devices set trusted = true where id = $1", [id])),
    ).rejects.toThrow(/VAULT_DEVICE_SESSION_MISMATCH/);
    await db.asUser(userId, (tx) => tx.query("update public.devices set trusted = true where id = $1", [id]));
    expect((await device(id)).trusted).toBe(true);
    await db.asSession(userId, other, (tx) => tx.query("update public.devices set trusted = false where id = $1", [id]));
    expect((await device(id)).trusted).toBe(false);
  });

  it("re-binding to a new session requires that session and drops trust", async () => {
    const userId = await db.createUser();
    const next = await db.createSession(userId);
    const id = randomUUID();
    await db.asUser(userId, (tx) =>
      tx.query("insert into public.devices (id, user_id, label, trusted) values ($1, $2, 'Laptop', true)", [id, userId]),
    );

    await expect(
      db.asUser(userId, (tx) => tx.query("update public.devices set session_id = $1 where id = $2", [next, id])),
    ).rejects.toThrow(/VAULT_DEVICE_SESSION_MISMATCH/);
    await expect(
      db.asSession(userId, next, (tx) => tx.query("update public.devices set session_id = null where id = $1", [id])),
    ).rejects.toThrow(/VAULT_DEVICE_SESSION_MISMATCH/);

    await db.asSession(userId, next, (tx) => tx.query("update public.devices set session_id = $1, trusted = true where id = $2", [next, id]));
    expect(await device(id)).toEqual({ trusted: false, session_id: next, revoked_at: null });
    await db.asSession(userId, next, (tx) => tx.query("update public.devices set trusted = true where id = $1", [id]));
    expect((await device(id)).trusted).toBe(true);
  });

  it("revocation is server-stamped, drops trust and is terminal for clients", async () => {
    const userId = await db.createUser();
    const id = randomUUID();
    await db.asUser(userId, (tx) =>
      tx.query("insert into public.devices (id, user_id, label, trusted) values ($1, $2, 'Lost phone', true)", [id, userId]),
    );
    await db.asUser(userId, (tx) => tx.query("update public.devices set revoked_at = '2000-01-01' where id = $1", [id]));
    const revoked = await device(id);
    expect(revoked.trusted).toBe(false);
    expect(revoked.revoked_at && Date.now() - revoked.revoked_at.getTime()).toBeLessThan(60_000);

    for (const assignment of ["trusted = true", "revoked_at = null", "label = 'Found phone'", `session_id = '${db.sessionOf(userId)}'`]) {
      await expect(
        db.asUser(userId, (tx) => tx.query(`update public.devices set ${assignment} where id = $1`, [id])),
        assignment,
      ).rejects.toThrow(/VAULT_DEVICE_REVOKED/);
    }
    expect((await db.asUser(userId, (tx) => tx.query("delete from public.devices where id = $1", [id]))).affectedRows).toBe(1);
  });

  it("service_role can manage trust and revocation directly", async () => {
    const userId = await db.createUser();
    const id = randomUUID();
    await db.asUser(userId, (tx) => tx.query("insert into public.devices (id, user_id, label) values ($1, $2, 'Tablet')", [id, userId]));
    await db.asServiceRole((tx) => tx.query("update public.devices set trusted = true, session_id = null where id = $1", [id]));
    expect(await device(id)).toEqual({ trusted: true, session_id: null, revoked_at: null });
    await db.asServiceRole((tx) => tx.query("update public.devices set revoked_at = now(), trusted = true where id = $1", [id]));
    expect((await device(id)).trusted).toBe(false);
  });

  it("other users cannot change trust", async () => {
    const res = await db.asUser(bob.userId, (tx) => tx.query("update public.devices set trusted = false, revoked_at = now() where id = $1", [alice.deviceId]));
    expect(res.affectedRows).toBe(0);
  });
});
