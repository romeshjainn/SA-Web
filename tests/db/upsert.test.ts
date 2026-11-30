import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./harness";
import { envelope, randomUUID, type TestEnvelope } from "./fixtures";

type UpsertResult = {
  status: "ok" | "conflict";
  revision: number;
  seq: number | null;
  server_envelope: TestEnvelope | null;
  server_deleted: boolean | null;
  server_client_updated_at: string | null;
};

let db: TestDb;
let userId: string;

async function upsert(
  id: string,
  env: TestEnvelope | null,
  baseRevision: number,
  opts: { deleted?: boolean; collection?: string; clientUpdatedAt?: string; as?: string } = {},
): Promise<UpsertResult> {
  return db.asUser(opts.as ?? userId, async (tx) => {
    const res = await tx.query<{ r: UpsertResult }>(
      "select public.vault_upsert_item($1, $2, $3, $4, $5, $6) as r",
      [
        id,
        opts.collection ?? "credentials",
        env,
        baseRevision,
        opts.deleted ?? false,
        opts.clientUpdatedAt ?? new Date().toISOString(),
      ],
    );
    return res.rows[0].r;
  });
}

async function revisions(id: string) {
  return db.asUser(userId, async (tx) => {
    const res = await tx.query<{ revision: number; deleted: boolean; envelope: TestEnvelope | null }>(
      "select revision, deleted, envelope from public.vault_item_revisions where item_id = $1 order by revision",
      [id],
    );
    return res.rows;
  });
}

beforeAll(async () => {
  db = await createTestDb();
  userId = await db.createUser();
});

afterAll(async () => {
  await db.close();
});

describe("vault_upsert_item", () => {
  it("creates an item at revision 1 with a server seq", async () => {
    const env = envelope();
    const res = await upsert(randomUUID(), env, 0);
    expect(res.status).toBe("ok");
    expect(res.revision).toBe(1);
    expect(typeof res.seq).toBe("number");
    expect(res.server_envelope).toEqual(env);
    expect(res.server_deleted).toBe(false);
  });

  it("is idempotent when a create is retried with the same envelope", async () => {
    const id = randomUUID();
    const env = envelope();
    const first = await upsert(id, env, 0);
    const retry = await upsert(id, env, 0);
    expect(retry).toEqual(first);
  });

  it("conflicts when a create races with a different envelope", async () => {
    const id = randomUUID();
    const winner = envelope();
    await upsert(id, winner, 0);
    const loser = await upsert(id, envelope(), 0);
    expect(loser.status).toBe("conflict");
    expect(loser.revision).toBe(1);
    expect(loser.server_envelope).toEqual(winner);
  });

  it("updates on matching base revision and bumps revision and seq", async () => {
    const id = randomUUID();
    const created = await upsert(id, envelope(), 0);
    const next = envelope();
    const updated = await upsert(id, next, 1);
    expect(updated.status).toBe("ok");
    expect(updated.revision).toBe(2);
    expect(updated.seq!).toBeGreaterThan(created.seq!);
    expect(updated.server_envelope).toEqual(next);
  });

  it("treats a replayed update (lost response) as success", async () => {
    const id = randomUUID();
    await upsert(id, envelope(), 0);
    const next = envelope();
    const applied = await upsert(id, next, 1);
    const replay = await upsert(id, next, 1);
    expect(replay).toEqual(applied);
    expect(await revisions(id)).toHaveLength(1);
  });

  it("returns the server state on a stale base revision", async () => {
    const id = randomUUID();
    await upsert(id, envelope(), 0);
    const serverEnv = envelope();
    const clientUpdatedAt = "2026-11-01T10:00:00.000Z";
    await upsert(id, serverEnv, 1, { clientUpdatedAt });
    const stale = await upsert(id, envelope(), 1);
    expect(stale).toMatchObject({
      status: "conflict",
      revision: 2,
      server_envelope: serverEnv,
      server_deleted: false,
    });
    expect(Date.parse(stale.server_client_updated_at!)).toBe(Date.parse(clientUpdatedAt));
  });

  it("reports a conflict when updating an item that does not exist", async () => {
    const res = await upsert(randomUUID(), envelope(), 3);
    expect(res).toMatchObject({ status: "conflict", revision: 0, server_envelope: null });
  });

  it("rejects collection changes, invalid envelopes and bad input", async () => {
    const id = randomUUID();
    await upsert(id, envelope(), 0, { collection: "notes" });
    await expect(upsert(id, envelope(), 1, { collection: "documents" })).rejects.toThrow(/VAULT_COLLECTION_MISMATCH/);
    await expect(upsert(randomUUID(), envelope(), 0, { collection: "secrets" })).rejects.toThrow(/check constraint/);
    await expect(upsert(randomUUID(), null, 0)).rejects.toThrow(/VAULT_ENVELOPE_REQUIRED/);
    await expect(upsert(randomUUID(), envelope(), -1)).rejects.toThrow(/VAULT_INVALID_BASE_REVISION/);
    await expect(
      upsert(randomUUID(), { v: 2, iv: "a", ct: "b" } as unknown as TestEnvelope, 0),
    ).rejects.toThrow(/vault_items_envelope_check/);
    for (const malformed of [{ v: 1, iv: "a" }, { iv: "a", ct: "b" }, { v: 1, iv: 1, ct: "b" }, ["v"]]) {
      await expect(upsert(randomUUID(), malformed as unknown as TestEnvelope, 0)).rejects.toThrow(
        /vault_items_envelope_check/,
      );
    }
    await expect(upsert("x".repeat(65), envelope(), 0)).rejects.toThrow(/vault_items_id_check/);
  });

  it("requires an authenticated user", async () => {
    await expect(
      db.asServiceRole((tx) =>
        tx.query("select public.vault_upsert_item('a', 'notes', $1, 0)", [envelope()]),
      ),
    ).rejects.toThrow(/VAULT_NOT_AUTHENTICATED/);
  });
});

describe("tombstones and revisions", () => {
  it("stores deletes as tombstones without ciphertext", async () => {
    const id = randomUUID();
    const original = envelope();
    await upsert(id, original, 0);
    const deleted = await upsert(id, envelope(), 1, { deleted: true });
    expect(deleted).toMatchObject({ status: "ok", revision: 2, server_envelope: null, server_deleted: true });

    const row = await db.asUser(userId, async (tx) => {
      const res = await tx.query<{ deleted: boolean; envelope: unknown }>(
        "select deleted, envelope from public.vault_items where id = $1",
        [id],
      );
      return res.rows[0];
    });
    expect(row).toEqual({ deleted: true, envelope: null });
    expect(await revisions(id)).toEqual([{ revision: 1, deleted: false, envelope: original }]);
  });

  it("tombstones are pulled by seq and can be restored", async () => {
    const id = randomUUID();
    const created = await upsert(id, envelope(), 0);
    const tomb = await upsert(id, null, 1, { deleted: true });
    const pulled = await db.asUser(userId, async (tx) => {
      const res = await tx.query<{ id: string; deleted: boolean }>(
        "select id, deleted from public.vault_items where seq > $1 order by seq",
        [created.seq],
      );
      return res.rows;
    });
    expect(pulled).toContainEqual({ id, deleted: true });
    const restored = await upsert(id, envelope(), tomb.revision);
    expect(restored).toMatchObject({ status: "ok", revision: 3, server_deleted: false });
  });

  it("keeps the last 20 previous versions per item", async () => {
    const id = randomUUID();
    let revision = (await upsert(id, envelope(), 0)).revision;
    for (let i = 0; i < 25; i++) {
      revision = (await upsert(id, envelope(), revision)).revision;
    }
    expect(revision).toBe(26);
    const kept = await revisions(id);
    expect(kept).toHaveLength(20);
    expect(kept[0].revision).toBe(6);
    expect(kept.at(-1)!.revision).toBe(25);
  });

  it("direct table writes still get server-owned revision, seq and history", async () => {
    const id = randomUUID();
    await upsert(id, envelope(), 0);
    await db.asUser(userId, (tx) =>
      tx.query("update public.vault_items set envelope = $1 where id = $2", [envelope(), id]),
    );
    const row = await db.asUser(userId, async (tx) => {
      const res = await tx.query<{ revision: number }>("select revision from public.vault_items where id = $1", [id]);
      return res.rows[0];
    });
    expect(row.revision).toBe(2);
    expect(await revisions(id)).toHaveLength(1);
  });

  it("removes items and history when the account is deleted", async () => {
    const doomed = await db.createUser();
    const id = randomUUID();
    await upsert(id, envelope(), 0, { as: doomed });
    await upsert(id, envelope(), 1, { as: doomed });
    await db.pg.query("delete from auth.users where id = $1", [doomed]);
    const left = await db.pg.query<{ n: number }>(
      "select (select count(*) from public.vault_items where user_id = $1)::int + (select count(*) from public.vault_item_revisions where user_id = $1)::int as n",
      [doomed],
    );
    expect(left.rows[0].n).toBe(0);
  });
});
