import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./harness";

let db: TestDb;

beforeEach(async () => {
  db = await createTestDb();
  await db.pg.exec("alter table auth.users enable trigger vault_guard_owner_insert");
});

afterEach(() => db.close());

type Owner = { login_email: string; user_id: string | null; password_set_at: Date | null };

const owner = async () => (await db.pg.query<Owner>("select login_email, user_id, password_set_at from public.vault_owner")).rows[0];
const claim = () =>
  db.asServiceRole((tx) => tx.query("insert into public.vault_owner (singleton) values (true) on conflict (singleton) do nothing"));
const addUser = (email: string, hash: string | null = "bcrypt-1") =>
  db.pg.query<{ id: string }>("insert into auth.users (email, encrypted_password) values ($1, $2) returning id", [email, hash]);

async function createOwner() {
  await claim();
  const { rows } = await addUser((await owner()).login_email);
  return rows[0].id;
}

describe("single owner account", () => {
  it("rejects sign-ups before and after the owner exists", async () => {
    await expect(addUser("stranger@example.test")).rejects.toThrow("VAULT_SINGLE_USER");
    await createOwner();
    await expect(addUser("stranger@example.test")).rejects.toThrow("VAULT_SINGLE_USER");
    expect((await db.pg.query("select 1 from auth.users")).rows).toHaveLength(1);
  });

  it("keeps a single row with an unguessable address", async () => {
    await claim();
    const first = await owner();
    await claim();
    expect(await owner()).toEqual(first);
    expect(first.login_email).toMatch(/^owner-[0-9a-f-]{36}@vault\.invalid$/);
    expect(first).toMatchObject({ user_id: null, password_set_at: null });
  });

  it("links the owner and ends setup in the transaction that writes the password", async () => {
    const id = await createOwner();
    expect((await owner()).user_id).toBe(id);
    expect((await owner()).password_set_at).not.toBeNull();
  });

  it("does not end setup for an account without a password", async () => {
    await claim();
    await addUser((await owner()).login_email, null);
    expect((await owner()).password_set_at).toBeNull();
  });

  it("freezes the owner address", async () => {
    const id = await createOwner();
    await expect(db.pg.query("update auth.users set email = 'x@example.test' where id = $1", [id])).rejects.toThrow("VAULT_OWNER_IDENTITY_FIXED");
    await db.pg.query("update auth.users set created_at = now() where id = $1", [id]);
  });

  it("is invisible to API roles and not editable by the service role", async () => {
    const id = await createOwner();
    await expect(db.asUser(id, (tx) => tx.query("select * from public.vault_owner"))).rejects.toThrow("permission denied");
    await expect(db.asAnon((tx) => tx.query("select * from public.vault_owner"))).rejects.toThrow("permission denied");
    for (const sql of ["update public.vault_owner set password_set_at = null", "delete from public.vault_owner", "insert into public.vault_owner (login_email) values ('a@b.co')"]) {
      await expect(db.asServiceRole((tx) => tx.query(sql))).rejects.toThrow("permission denied");
    }
  });

  it("returns to setup when the account is deleted", async () => {
    const id = await createOwner();
    await db.pg.query("delete from auth.users where id = $1", [id]);
    expect(await owner()).toBeUndefined();
  });
});

describe("password change", () => {
  it("deletes every session and untrusts every device at once", async () => {
    const id = await createOwner();
    const sessions = [await db.createSession(id), await db.createSession(id)];
    const device = "11111111-1111-4111-8111-111111111111";
    await db.asSession(id, sessions[0], async (tx) => {
      await tx.query("insert into public.devices (id, user_id, label) values ($1, $2, 'Laptop')", [device, id]);
      await tx.query("update public.devices set trusted = true where id = $1", [device]);
    });
    const before = (await owner()).password_set_at!;

    await db.pg.query("update auth.users set encrypted_password = 'bcrypt-2' where id = $1", [id]);

    expect((await db.pg.query("select 1 from auth.sessions")).rows).toHaveLength(0);
    expect((await db.pg.query("select 1 from auth.refresh_tokens")).rows).toHaveLength(0);
    expect((await db.pg.query("select trusted, revoked_at is not null as revoked from public.devices")).rows).toEqual([{ trusted: false, revoked: true }]);
    expect((await owner()).password_set_at!.getTime()).toBeGreaterThan(before.getTime());
    for (const session of sessions) {
      const { rows } = await db.asSession(id, session, (tx) => tx.query<{ ok: boolean }>("select public.vault_session_active() as ok"));
      expect(rows[0].ok).toBe(false);
    }
  });

  it("leaves sessions alone for unrelated account updates", async () => {
    const id = await createOwner();
    await db.createSession(id);
    await db.pg.query("update auth.users set created_at = now(), encrypted_password = encrypted_password where id = $1", [id]);
    expect((await db.pg.query("select 1 from auth.sessions")).rows).toHaveLength(1);
  });
});
