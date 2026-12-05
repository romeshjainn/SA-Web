/**
 * Two-user RLS isolation on a real (PGlite) Postgres, using a table built exactly per the
 * convention in supabase/migrations/0001_foundation.sql. Synthetic data only.
 */
import { createTestDb } from "@/core/data/server/testing";
import type { PgliteDb } from "@/core/data/server/pglite";
import { DbReentrancyError, ExecutorClosedError, InvalidUserIdError } from "@/core/data/server/session";
import type { DbExecutor } from "@/core/data/server/types";

jest.setTimeout(60_000);

const USER_A = "aaaaaaaa-0000-4000-8000-00000000000a";
const USER_B = "bbbbbbbb-0000-4000-8000-00000000000b";
const CANARY = "CANARY-SECRET-7f3a";

const CONVENTION_TABLE = `
create table public.notes (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.notes enable row level security;
alter table public.notes force row level security;
create policy notes_owner_select on public.notes for select to vault_app
  using (owner_id = public.app_current_user_id());
create policy notes_owner_insert on public.notes for insert to vault_app
  with check (owner_id = public.app_current_user_id());
create policy notes_owner_update on public.notes for update to vault_app
  using (owner_id = public.app_current_user_id())
  with check (owner_id = public.app_current_user_id());
create policy notes_owner_delete on public.notes for delete to vault_app
  using (owner_id = public.app_current_user_id());
revoke all on public.notes from public;
grant select, insert, update, delete on public.notes to vault_app;
create trigger notes_touch_updated_at before update on public.notes
  for each row execute function public.app_touch_updated_at();
`;

describe("RLS convention (two users)", () => {
  let db: PgliteDb;
  let noteA: string;

  beforeAll(async () => {
    db = await createTestDb();
    await db.migrationTransaction((tx) => tx.exec(CONVENTION_TABLE));
  });

  afterAll(async () => {
    await db.close();
  });

  beforeEach(async () => {
    await db.privileged.query("delete from public.notes");
    const { rows } = await db.withUser(USER_A, (tx) =>
      tx.query<{ id: string }>("insert into notes (owner_id, body) values ($1, $2) returning id", [
        USER_A,
        `${CANARY} note of A`,
      ]),
    );
    noteA = rows[0]!.id;
  });

  const count = (tx: DbExecutor) =>
    tx.query<{ n: number }>("select count(*)::int as n from notes").then((r) => r.rows[0]?.n);

  it("owner A sees its own row", async () => {
    expect(await db.withUser(USER_A, count)).toBe(1);
  });

  it("user B sees 0 rows of A", async () => {
    expect(await db.withUser(USER_B, count)).toBe(0);
    const byId = await db.withUser(USER_B, (tx) => tx.query("select * from notes where id = $1", [noteA]));
    expect(byId.rows).toHaveLength(0);
  });

  it("user B cannot update or delete A's rows", async () => {
    const upd = await db.withUser(USER_B, (tx) =>
      tx.query("update notes set body = 'pwned' where id = $1", [noteA]),
    );
    expect(upd.rowCount).toBe(0);
    const del = await db.withUser(USER_B, (tx) => tx.query("delete from notes where id = $1", [noteA]));
    expect(del.rowCount).toBe(0);
    const still = await db.privileged.query<{ body: string }>("select body from notes where id = $1", [noteA]);
    expect(still.rows[0]?.body).toBe(`${CANARY} note of A`);
  });

  it("user B cannot insert a row owned by A", async () => {
    await expect(
      db.withUser(USER_B, (tx) =>
        tx.query("insert into notes (owner_id, body) values ($1, 'forged')", [USER_A]),
      ),
    ).rejects.toThrow(/row-level security/);
    expect(await db.withUser(USER_A, count)).toBe(1);
  });

  it("owner A cannot re-assign its row to B", async () => {
    await expect(
      db.withUser(USER_A, (tx) => tx.query("update notes set owner_id = $1 where id = $2", [USER_B, noteA])),
    ).rejects.toThrow(/row-level security/);
  });

  it("owner A can update its row and updated_at is touched", async () => {
    const before = await db.privileged.query<{ updated_at: Date }>("select updated_at from notes where id = $1", [noteA]);
    await new Promise((r) => setTimeout(r, 5));
    const upd = await db.withUser(USER_A, (tx) =>
      tx.query("update notes set body = 'edited' where id = $1", [noteA]),
    );
    expect(upd.rowCount).toBe(1);
    const after = await db.privileged.query<{ updated_at: Date }>("select updated_at from notes where id = $1", [noteA]);
    expect(after.rows[0]!.updated_at.getTime()).toBeGreaterThan(before.rows[0]!.updated_at.getTime());
  });

  it("anonymous sees nothing and cannot insert", async () => {
    expect(await db.withAnonymous(count)).toBe(0);
    await expect(
      db.withAnonymous((tx) => tx.query("insert into notes (owner_id, body) values ($1, 'x')", [USER_A])),
    ).rejects.toThrow(/row-level security/);
  });

  it("scoped transactions run as vault_app and reset afterwards", async () => {
    const inside = await db.withUser(USER_A, (tx) =>
      tx.query<{ u: string; id: string | null }>("select current_user as u, app_current_user_id()::text as id"),
    );
    expect(inside.rows[0]).toEqual({ u: "vault_app", id: USER_A });
    const outside = await db.privileged.query<{ u: string; id: string | null }>(
      "select current_user as u, app_current_user_id()::text as id",
    );
    expect(outside.rows[0]).toEqual({ u: "postgres", id: null });
  });

  it("vault_app cannot read migration history or write app_meta", async () => {
    await expect(db.withUser(USER_A, (tx) => tx.query("select * from schema_migrations"))).rejects.toThrow(
      /permission denied/,
    );
    await expect(
      db.withAnonymous((tx) => tx.query("insert into app_meta values ('x', 'y')")),
    ).rejects.toThrow(/permission denied/);
  });

  it.each(["", "not-a-uuid", "aaaaaaaa-0000-4000-8000-00000000000a' or '1'='1", `${USER_A} `])(
    "rejects invalid user id %p without touching the database",
    async (bad) => {
      const fn = jest.fn();
      await expect(db.withUser(bad, fn)).rejects.toBeInstanceOf(InvalidUserIdError);
      expect(fn).not.toHaveBeenCalled();
    },
  );

  it("invalid user id error does not echo the input", async () => {
    await expect(db.withUser(CANARY, async () => 1)).rejects.toThrow(
      expect.objectContaining({ message: expect.not.stringContaining(CANARY) }),
    );
  });

  it("concurrent withUser calls never leak app.user_id into each other", async () => {
    const users = Array.from({ length: 20 }, (_, i) => (i % 2 === 0 ? USER_A : USER_B));
    const seen = await Promise.all(
      users.map((u) =>
        db.withUser(u, async (tx) => {
          const first = await tx.query<{ id: string }>("select app_current_user_id()::text as id");
          await new Promise((r) => setTimeout(r, Math.random() * 5));
          const visible = await count(tx);
          const second = await tx.query<{ id: string }>("select app_current_user_id()::text as id");
          return { u, first: first.rows[0]?.id, second: second.rows[0]?.id, visible };
        }),
      ),
    );
    for (const s of seen) {
      expect(s.first).toBe(s.u);
      expect(s.second).toBe(s.u);
      expect(s.visible).toBe(s.u === USER_A ? 1 : 0);
    }
  });

  it("re-entering the Db from inside a transaction fails fast instead of deadlocking", async () => {
    await expect(db.withUser(USER_A, () => db.withUser(USER_B, count))).rejects.toBeInstanceOf(DbReentrancyError);
    await expect(db.withUser(USER_A, () => db.privileged.query("select 1"))).rejects.toBeInstanceOf(DbReentrancyError);
  });

  it("CR-19: a Db call issued from a callback's async context after the transaction ended runs", async () => {
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });
    let later: Promise<number | undefined> | undefined;
    await db.withUser(USER_A, async () => {
      // Fire-and-forget continuation registered inside the callback, executed after it finished.
      later = gate.then(() => db.withUser(USER_A, count));
    });
    release();
    await expect(later).resolves.toBe(1);
  });

  it("SEC-04: vault_app cannot create temp tables and temp schema is searched last", async () => {
    await expect(
      db.withUser(USER_A, (tx) => tx.query("create temp table notes (owner_id uuid, body text)")),
    ).rejects.toThrow(/permission denied/);
    const privs = await db.privileged.query<{ app: boolean; runtime: boolean; pub: boolean }>(
      `select has_database_privilege('vault_app', current_database(), 'TEMP') as app,
              has_database_privilege('vault_runtime', current_database(), 'TEMP') as runtime,
              exists (select 1 from pg_database d, aclexplode(coalesce(d.datacl, acldefault('d', d.datdba))) a
                       where d.datname = current_database() and a.grantee = 0 and a.privilege_type = 'TEMPORARY') as pub`,
    );
    expect(privs.rows[0]).toEqual({ app: false, runtime: false, pub: false });
    const path = await db.withUser(USER_A, (tx) => tx.query<{ search_path: string }>("show search_path"));
    expect(path.rows[0]?.search_path).toBe("pg_catalog, public, pg_temp");
  });

  it("a leaked tx executor cannot be used after its transaction", async () => {
    let leaked: DbExecutor | undefined;
    await db.withUser(USER_A, async (tx) => {
      leaked = tx;
    });
    await expect(leaked!.query("select * from notes")).rejects.toBeInstanceOf(ExecutorClosedError);
  });

  it("a throwing callback rolls back its writes", async () => {
    await expect(
      db.withUser(USER_A, async (tx) => {
        await tx.query("insert into notes (owner_id, body) values ($1, 'rolled back')", [USER_A]);
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(await db.withUser(USER_A, count)).toBe(1);
  });
});
