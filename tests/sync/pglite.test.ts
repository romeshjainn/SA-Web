import "fake-indexeddb/auto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSyncEngine, type SyncEngine, type SyncSupabaseClient } from "@/lib/sync/engine";
import type { RemoteChangeBatch } from "@/lib/sync/types";
import { createTestDb, type TestDb } from "../db/harness";
import { isoAt, makeEnvelope } from "./fake-remote";

type Filter = { sql: string; value: unknown };

function toIso(value: unknown): unknown {
  return value instanceof Date ? value.toISOString() : value;
}

/** Minimal PostgREST stand-in that runs the engine's queries against the real migrations as `authenticated`. */
function pgliteClient(db: TestDb, userId: string): SyncSupabaseClient {
  const rpc = async (name: string, args: Record<string, unknown>) => {
    if (name === "vault_session_active") {
      const data = await db.asUser(userId, async (tx) => {
        const res = await tx.query<{ r: boolean }>("select public.vault_session_active() as r");
        return res.rows[0]?.r ?? false;
      });
      return { data, error: null, status: 200 };
    }
    if (name !== "vault_upsert_item") throw new Error("unknown rpc");
    try {
      const data = await db.asUser(userId, async (tx) => {
        const res = await tx.query<{ r: unknown }>(
          "select public.vault_upsert_item($1, $2, $3, $4, $5, $6) as r",
          [args.p_id, args.p_collection, args.p_envelope, args.p_base_revision, args.p_deleted, args.p_client_updated_at],
        );
        return res.rows[0]?.r ?? null;
      });
      return { data, error: null, status: 200 };
    } catch (error) {
      const e = error as { message?: string; code?: string };
      return { data: null, error: { message: e.message ?? "", code: e.code ?? "" }, status: 400 };
    }
  };

  const keyringQuery = () => {
    const query = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => {
        const res = await db.asUser(userId, (tx) =>
          tx.query<{ unlock_epoch: number }>("select unlock_epoch from public.vault_keyring where user_id = $1::uuid", [userId]),
        );
        return { data: res.rows[0] ?? null, error: null, status: 200 };
      },
    };
    return query;
  };

  const from = (table: string) => {
    if (table === "vault_keyring") return keyringQuery();
    const filters: Filter[] = [];
    let limit: number | null = null;
    const builder = {
      select: () => builder,
      eq: (col: string) => {
        if (col === "user_id") filters.push({ sql: "user_id = $?::uuid", value: userId });
        return builder;
      },
      gt: (_col: string, value: unknown) => {
        filters.push({ sql: "seq > $?", value });
        return builder;
      },
      in: (_col: string, values: unknown) => {
        filters.push({ sql: "id = any($?::text[])", value: values });
        return builder;
      },
      order: () => builder,
      limit: (n: number) => {
        limit = n;
        return builder;
      },
      then: (resolve: (value: unknown) => void, reject: (reason: unknown) => void) => {
        const params: unknown[] = [];
        const where = filters.map((f) => {
          params.push(f.value);
          return f.sql.replace("$?", `$${params.length}`);
        });
        const sql = `select id, collection, envelope, revision, deleted, key_version, client_updated_at, updated_at, seq
          from public.vault_items ${where.length ? `where ${where.join(" and ")}` : ""}
          order by seq asc ${limit ? `limit ${limit}` : ""}`;
        db.asUser(userId, (tx) => tx.query<Record<string, unknown>>(sql, params))
          .then((res) => {
            const data = res.rows.map((row) => ({
              ...row,
              seq: Number(row.seq),
              client_updated_at: toIso(row.client_updated_at),
              updated_at: toIso(row.updated_at),
            }));
            resolve({ data, error: null, status: 200 });
          })
          .catch(reject);
      },
    };
    return builder;
  };

  return { rpc, from } as unknown as SyncSupabaseClient;
}

describe("sync engine against the real schema (PGlite)", () => {
  let db: TestDb;
  let userId: string;
  const engines: SyncEngine[] = [];

  beforeAll(async () => {
    db = await createTestDb();
    userId = await db.createUser();
  });

  afterAll(async () => {
    await Promise.all(engines.map((e) => e.stop()));
    await db.close();
  });

  function device(offlineEnabled = false) {
    const engine = createSyncEngine({
      userId: crypto.randomUUID(),
      supabase: pgliteClient(db, userId),
      offlineEnabled,
      persistOfflineFlag: false,
      realtime: false,
      pageSize: 2,
    });
    engines.push(engine);
    return engine;
  }

  it("round-trips create, update, conflict and delete between two devices", async () => {
    const a = device(true);
    const b = device();
    const bBatches: RemoteChangeBatch[] = [];
    b.onRemoteChanges((batch) => bBatches.push(batch));

    for (let i = 0; i < 3; i++) {
      await a.enqueue({ id: `n${i}`, collection: "notes", envelope: makeEnvelope(), clientUpdatedAt: isoAt(i) });
    }
    expect(await a.syncNow()).toMatchObject({ state: "idle", pending: 0, offlineReady: true });
    await b.syncNow();
    expect(bBatches.flatMap((x) => x.rows).map((r) => r.id).sort()).toEqual(["n0", "n1", "n2"]);

    const fromB = makeEnvelope("b");
    const fromA = makeEnvelope("a");
    await b.enqueue({ id: "n0", collection: "notes", envelope: fromB, clientUpdatedAt: isoAt(30) });
    await a.enqueue({ id: "n0", collection: "notes", envelope: fromA, clientUpdatedAt: isoAt(20) });
    await b.syncNow();
    const aBatches: RemoteChangeBatch[] = [];
    a.onRemoteChanges((batch) => aBatches.push(batch));
    await a.syncNow();
    expect(aBatches.flatMap((x) => x.conflicts)).toEqual([expect.objectContaining({ id: "n0", winner: "server", preserved: true })]);
    expect(aBatches.flatMap((x) => x.rows)).toEqual([expect.objectContaining({ id: "n0", envelope: fromB })]);

    const revisions = await db.asUser(userId, (tx) =>
      tx.query<{ revision: number; envelope: unknown }>(
        "select revision, envelope from public.vault_item_revisions where item_id = 'n0' order by revision",
      ),
    );
    expect(revisions.rows.map((r) => r.revision)).toEqual([1, 2, 3]);
    expect(revisions.rows[2]?.envelope).toEqual(fromA);
    const current = await db.asUser(userId, (tx) =>
      tx.query<{ envelope: unknown; client_updated_at: Date }>("select envelope, client_updated_at from public.vault_items where id = 'n0'"),
    );
    expect(current.rows[0]?.envelope).toEqual(fromB);
    expect(new Date(current.rows[0]!.client_updated_at).toISOString()).toBe(isoAt(30));

    await a.enqueue({ id: "n1", collection: "notes", envelope: null, deleted: true, clientUpdatedAt: isoAt(40) });
    await a.syncNow();
    bBatches.length = 0;
    await b.syncNow();
    expect(bBatches.flatMap((x) => x.rows)).toEqual([
      expect.objectContaining({ id: "n0", envelope: fromB, revision: 4 }),
      expect.objectContaining({ id: "n1", deleted: true, envelope: null }),
    ]);

    await b.enqueue({ id: "n2", collection: "credentials", envelope: makeEnvelope() });
    expect(await b.syncNow()).toMatchObject({ state: "error", errorCode: "collection_mismatch", failed: 1 });
  });

  it("local edit wins when newer and the overwritten version is kept server-side", async () => {
    const a = device();
    const b = device();
    await a.enqueue({ id: "w", collection: "notes", envelope: makeEnvelope(), clientUpdatedAt: isoAt(1) });
    await a.syncNow();
    await b.syncNow();
    const older = makeEnvelope("older");
    const newer = makeEnvelope("newer");
    await b.enqueue({ id: "w", collection: "notes", envelope: older, clientUpdatedAt: isoAt(2) });
    await a.enqueue({ id: "w", collection: "notes", envelope: newer, clientUpdatedAt: isoAt(3) });
    await b.syncNow();
    await a.syncNow();
    const rows = await db.asUser(userId, (tx) =>
      tx.query<{ envelope: unknown; revision: number }>("select envelope, revision from public.vault_items where id = 'w'"),
    );
    expect(rows.rows[0]).toEqual({ envelope: newer, revision: 3 });
    const kept = await db.asUser(userId, (tx) =>
      tx.query<{ envelope: unknown }>("select envelope from public.vault_item_revisions where item_id = 'w' and revision = 2"),
    );
    expect(kept.rows[0]?.envelope).toEqual(older);
  });
});
