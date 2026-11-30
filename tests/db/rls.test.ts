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

type Fixture = {
  userId: string;
  itemId: string;
  attachmentId: string;
  shareId: string;
  deviceId: string;
};

let db: TestDb;
let alice: Fixture;
let bob: Fixture;

async function seedUser(userId: string): Promise<Fixture> {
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
      "insert into public.attachments (id, user_id, item_id, size_bytes, sha256, wrapped_key) values ($1, $2, $3, 1024, $4, $5)",
      [attachmentId, userId, itemId, sha256Hex(), envelope()],
    );
    await tx.query(
      "insert into public.shares (id, user_id, token_hash, expires_at, allow_download) values ($1, $2, $3, $4, true)",
      [shareId, userId, tokenHash(), hoursFromNow(24)],
    );
    await tx.query("insert into public.devices (id, user_id, label) values ($1, $2, 'Chrome on Windows')", [
      deviceId,
      userId,
    ]);
    await tx.query("insert into storage.objects (bucket_id, name, owner) values ('attachments', $1, $2)", [
      `${userId}/${attachmentId}`,
      userId,
    ]);
    await tx.query("insert into storage.objects (bucket_id, name, owner) values ('shares', $1, $2)", [
      `${userId}/${shareId}/bundle`,
      userId,
    ]);
  });
  await db.asServiceRole((tx) =>
    tx.query("insert into public.share_access_log (share_id, user_id, action, device) values ($1, $2, 'viewed', 'Firefox on Linux')", [
      shareId,
      userId,
    ]),
  );
  return { userId, itemId, attachmentId, shareId, deviceId };
}

async function count(tx: Transaction, sql: string, params: unknown[] = []): Promise<number> {
  const res = await tx.query<{ n: number }>(`select count(*)::int as n from (${sql}) q`, params);
  return res.rows[0].n;
}

beforeAll(async () => {
  db = await createTestDb();
  alice = await seedUser(await db.createUser("alice@example.test"));
  bob = await seedUser(await db.createUser("bob@example.test"));
});

afterAll(async () => {
  await db.close();
});

const OWNED_TABLES = [
  "vault_keyring",
  "vault_items",
  "vault_item_revisions",
  "attachments",
  "shares",
  "share_access_log",
  "devices",
] as const;

describe("owner access", () => {
  it.each(OWNED_TABLES)("owner sees only their own rows in %s", async (table) => {
    await db.asUser(alice.userId, async (tx) => {
      expect(await count(tx, `select 1 from public.${table}`)).toBeGreaterThan(0);
      expect(await count(tx, `select 1 from public.${table} where user_id <> $1`, [alice.userId])).toBe(0);
    });
  });

  it("owner can revoke their share and delete their device and attachment", async () => {
    const owner = await seedUser(await db.createUser());
    await db.asUser(owner.userId, async (tx) => {
      const revoked = await tx.query("update public.shares set revoked_at = now() where id = $1", [owner.shareId]);
      expect(revoked.affectedRows).toBe(1);
      expect((await tx.query("delete from public.devices where id = $1", [owner.deviceId])).affectedRows).toBe(1);
      expect((await tx.query("delete from public.attachments where id = $1", [owner.attachmentId])).affectedRows).toBe(1);
    });
  });
});

describe("cross-user isolation", () => {
  it.each(OWNED_TABLES)("another user cannot read %s rows", async (table) => {
    await db.asUser(bob.userId, async (tx) => {
      expect(await count(tx, `select 1 from public.${table} where user_id = $1`, [alice.userId])).toBe(0);
    });
  });

  it("cannot update another user's rows", async () => {
    await db.asUser(bob.userId, async (tx) => {
      const keyring = await tx.query("update public.vault_keyring set wrapped_key = $1 where user_id = $2", [
        envelope(),
        alice.userId,
      ]);
      expect(keyring.affectedRows).toBe(0);
      const items = await tx.query("update public.vault_items set deleted = true where user_id = $1", [alice.userId]);
      expect(items.affectedRows).toBe(0);
      const attachments = await tx.query("update public.attachments set deleted = true where user_id = $1", [
        alice.userId,
      ]);
      expect(attachments.affectedRows).toBe(0);
      const shares = await tx.query("update public.shares set revoked_at = now() where user_id = $1", [alice.userId]);
      expect(shares.affectedRows).toBe(0);
      const devices = await tx.query("update public.devices set label = 'pwned' where user_id = $1", [alice.userId]);
      expect(devices.affectedRows).toBe(0);
    });
  });

  it("cannot delete another user's rows", async () => {
    await db.asUser(bob.userId, async (tx) => {
      for (const table of ["attachments", "shares", "devices"]) {
        const res = await tx.query(`delete from public.${table} where user_id = $1`, [alice.userId]);
        expect(res.affectedRows).toBe(0);
      }
    });
    await db.asUser(alice.userId, async (tx) => {
      expect(await count(tx, "select 1 from public.attachments where id = $1", [alice.attachmentId])).toBe(1);
      expect(await count(tx, "select 1 from public.shares where id = $1", [alice.shareId])).toBe(1);
      expect(await count(tx, "select 1 from public.devices where id = $1", [alice.deviceId])).toBe(1);
    });
  });

  it.each(["vault_keyring", "vault_items", "vault_item_revisions", "share_access_log", "rate_limits"])(
    "nobody can hard-delete from %s through the API role",
    async (table) => {
      await expect(
        db.asUser(alice.userId, (tx) => tx.query(`delete from public.${table}`)),
      ).rejects.toThrow(PERMISSION_DENIED);
    },
  );

  it("cannot insert rows owned by another user", async () => {
    const attempts: Array<[string, unknown[]]> = [
      [
        "insert into public.vault_keyring (user_id, kdf, wrapped_key) values ($1, $2, $3)",
        [randomUUID(), kdf(), envelope()],
      ],
      [
        "insert into public.vault_items (user_id, id, collection, envelope) values ($1, 'x', 'notes', $2)",
        [alice.userId, envelope()],
      ],
      [
        "insert into public.attachments (id, user_id, size_bytes, sha256, wrapped_key) values ($1, $2, 10, $3, $4)",
        [randomUUID(), alice.userId, sha256Hex(), envelope()],
      ],
      [
        "insert into public.shares (user_id, token_hash, expires_at) values ($1, $2, $3)",
        [alice.userId, tokenHash(), hoursFromNow(1)],
      ],
      ["insert into public.devices (user_id, label) values ($1, 'evil')", [alice.userId]],
    ];
    for (const [sql, params] of attempts) {
      await expect(db.asUser(bob.userId, (tx) => tx.query(sql, params))).rejects.toThrow(RLS_VIOLATION);
    }
  });

  it("cannot insert revisions or access log entries directly", async () => {
    await expect(
      db.asUser(alice.userId, (tx) =>
        tx.query(
          "insert into public.vault_item_revisions (user_id, item_id, revision, envelope, deleted) values ($1, $2, 99, $3, false)",
          [alice.userId, alice.itemId, envelope()],
        ),
      ),
    ).rejects.toThrow(PERMISSION_DENIED);
    await expect(
      db.asUser(alice.userId, (tx) =>
        tx.query("insert into public.share_access_log (share_id, user_id, action) values ($1, $2, 'viewed')", [
          alice.shareId,
          alice.userId,
        ]),
      ),
    ).rejects.toThrow(PERMISSION_DENIED);
  });

  it("upsert RPC is scoped to the caller even when ids collide", async () => {
    const result = await db.asUser(bob.userId, async (tx) => {
      const res = await tx.query<{ r: { status: string; revision: number } }>(
        "select public.vault_upsert_item($1, 'notes', $2, 0, false, now()) as r",
        [alice.itemId, envelope()],
      );
      return res.rows[0].r;
    });
    expect(result).toMatchObject({ status: "ok", revision: 1 });
    const aliceRow = await db.asUser(alice.userId, async (tx) => {
      const res = await tx.query<{ revision: number }>("select revision from public.vault_items where id = $1", [
        alice.itemId,
      ]);
      return res.rows;
    });
    expect(aliceRow).toEqual([{ revision: 2 }]);
  });
});

describe("column-level protections", () => {
  it("clients cannot set server-owned item columns", async () => {
    for (const column of ["seq = 1", "revision = 1000", "updated_at = now()", "collection = 'documents'", "user_id = user_id"]) {
      await expect(
        db.asUser(alice.userId, (tx) => tx.query(`update public.vault_items set ${column} where id = $1`, [alice.itemId])),
      ).rejects.toThrow(PERMISSION_DENIED);
    }
  });

  it("share owners can only revoke, never edit or un-revoke", async () => {
    for (const column of ["allow_download = false", "expires_at = now() + interval '300 days'", "view_count = 0", "max_views = 5"]) {
      await expect(
        db.asUser(alice.userId, (tx) => tx.query(`update public.shares set ${column} where id = $1`, [alice.shareId])),
      ).rejects.toThrow(PERMISSION_DENIED);
    }
    const shareId = randomUUID();
    await db.asUser(alice.userId, async (tx) => {
      await tx.query("insert into public.shares (id, user_id, token_hash, expires_at) values ($1, $2, $3, $4)", [
        shareId,
        alice.userId,
        tokenHash(),
        hoursFromNow(2),
      ]);
      await tx.query("update public.shares set revoked_at = '2000-01-01' where id = $1", [shareId]);
      const res = await tx.query<{ recent: boolean }>(
        "select revoked_at > now() - interval '1 minute' as recent from public.shares where id = $1",
        [shareId],
      );
      expect(res.rows[0].recent).toBe(true);
    });
    await expect(
      db.asUser(alice.userId, (tx) => tx.query("update public.shares set revoked_at = null where id = $1", [shareId])),
    ).rejects.toThrow(/VAULT_SHARE_ALREADY_REVOKED/);
  });

  it("access log owner is derived from the share, not the caller", async () => {
    await db.asServiceRole((tx) =>
      tx.query("insert into public.share_access_log (share_id, user_id, action) values ($1, $2, 'downloaded')", [
        alice.shareId,
        bob.userId,
      ]),
    );
    const bobSees = await db.asUser(bob.userId, (tx) =>
      count(tx, "select 1 from public.share_access_log where share_id = $1", [alice.shareId]),
    );
    expect(bobSees).toBe(0);
    const aliceSees = await db.asUser(alice.userId, (tx) =>
      count(tx, "select 1 from public.share_access_log where share_id = $1 and action = 'downloaded'", [alice.shareId]),
    );
    expect(aliceSees).toBe(1);
  });

  it("deleted attachments cannot be resurrected", async () => {
    const id = randomUUID();
    await db.asUser(alice.userId, async (tx) => {
      await tx.query(
        "insert into public.attachments (id, user_id, size_bytes, sha256, wrapped_key) values ($1, $2, 10, $3, $4)",
        [id, alice.userId, sha256Hex(), envelope()],
      );
      await tx.query("update public.attachments set deleted = true where id = $1", [id]);
    });
    await expect(
      db.asUser(alice.userId, (tx) => tx.query("update public.attachments set deleted = false where id = $1", [id])),
    ).rejects.toThrow(/VAULT_ATTACHMENT_DELETED/);
  });
});

describe("anon role", () => {
  it.each([...OWNED_TABLES, "rate_limits"])("anon has no privileges on %s", async (table) => {
    await expect(db.asAnon((tx) => tx.query(`select 1 from public.${table} limit 1`))).rejects.toThrow(
      PERMISSION_DENIED,
    );
  });

  it.each([
    "select public.vault_upsert_item('a', 'notes', '{\"v\":1,\"iv\":\"a\",\"ct\":\"b\"}'::jsonb, 0)",
    "select public.check_rate_limit('k', 1, 60)",
    "select public.share_register_view(gen_random_uuid())",
    "select * from public.purge_expired_shares()",
    "select public.purge_old_revisions()",
    "select public.purge_rate_limits()",
  ])("anon cannot execute %s", async (sql) => {
    await expect(db.asAnon((tx) => tx.query(sql))).rejects.toThrow(PERMISSION_DENIED);
  });

  it("anon cannot read or write storage objects", async () => {
    const seen = await db.asAnon((tx) => count(tx, "select 1 from storage.objects"));
    expect(seen).toBe(0);
    await expect(
      db.asAnon((tx) =>
        tx.query("insert into storage.objects (bucket_id, name) values ('attachments', $1)", [`${alice.userId}/x`]),
      ),
    ).rejects.toThrow(RLS_VIOLATION);
  });
});

describe("service-only functions", () => {
  it.each([
    "select public.check_rate_limit('k', 1, 60)",
    "select public.share_register_view(gen_random_uuid())",
    "select * from public.purge_expired_shares()",
    "select public.purge_old_revisions()",
    "select public.purge_rate_limits()",
  ])("authenticated cannot execute %s", async (sql) => {
    await expect(db.asUser(alice.userId, (tx) => tx.query(sql))).rejects.toThrow(PERMISSION_DENIED);
  });
});

describe("storage policies", () => {
  it("buckets are private", async () => {
    const res = await db.pg.query<{ id: string; public: boolean }>(
      "select id, public from storage.buckets where id in ('attachments', 'shares') order by id",
    );
    expect(res.rows).toEqual([
      { id: "attachments", public: false },
      { id: "shares", public: false },
    ]);
  });

  it("owners see only their own objects", async () => {
    await db.asUser(alice.userId, async (tx) => {
      const res = await tx.query<{ name: string }>("select name from storage.objects");
      expect(res.rows.length).toBe(2);
      for (const row of res.rows) expect(row.name.startsWith(`${alice.userId}/`)).toBe(true);
    });
  });

  it("cannot write into another user's folder", async () => {
    for (const [bucket, name] of [
      ["attachments", `${alice.userId}/${randomUUID()}`],
      ["shares", `${alice.userId}/${randomUUID()}/bundle`],
    ]) {
      await expect(
        db.asUser(bob.userId, (tx) =>
          tx.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, name]),
        ),
      ).rejects.toThrow(RLS_VIOLATION);
    }
  });

  it("cannot update or delete another user's objects", async () => {
    await db.asUser(bob.userId, async (tx) => {
      const upd = await tx.query("update storage.objects set metadata = '{}' where name like $1", [`${alice.userId}/%`]);
      expect(upd.affectedRows).toBe(0);
      const del = await tx.query("delete from storage.objects where name like $1", [`${alice.userId}/%`]);
      expect(del.affectedRows).toBe(0);
    });
    const remaining = await db.pg.query<{ n: number }>(
      "select count(*)::int as n from storage.objects where name like $1",
      [`${alice.userId}/%`],
    );
    expect(remaining.rows[0].n).toBe(2);
  });

  it("rejects malformed paths and unknown buckets", async () => {
    const bad: Array<[string, string]> = [
      ["attachments", "no-folder"],
      ["attachments", `${alice.userId}/nested/${randomUUID()}`],
      ["shares", `${alice.userId}/no-share-folder`],
      ["avatars", `${alice.userId}/x`],
    ];
    for (const [bucket, name] of bad) {
      if (bucket === "avatars") {
        await db.pg.query("insert into storage.buckets (id, name, public) values ('avatars', 'avatars', false) on conflict do nothing");
      }
      await expect(
        db.asUser(alice.userId, (tx) =>
          tx.query("insert into storage.objects (bucket_id, name) values ($1, $2)", [bucket, name]),
        ),
      ).rejects.toThrow(RLS_VIOLATION);
    }
  });
});
