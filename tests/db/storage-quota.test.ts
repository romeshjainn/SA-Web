import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./harness";
import { envelope, hoursFromNow, randomUUID, sha256Hex, tokenHash } from "./fixtures";

const OBJECT_BYTES = 26_214_400;

let db: TestDb;

beforeAll(async () => {
  db = await createTestDb();
});

afterAll(async () => {
  await db.close();
});

async function seedObjects(bucket: string, names: string[], size: number | null, createdAt = "now()") {
  await db.asServiceRole(async (tx) => {
    for (const name of names) {
      await tx.query(
        `insert into storage.objects (bucket_id, name, metadata, created_at) values ($1, $2, $3, ${createdAt})`,
        [bucket, name, size === null ? null : { size }],
      );
    }
  });
}

function userInsert(userId: string, bucket: string, name: string) {
  return db.asUser(userId, (tx) =>
    tx.query("insert into storage.objects (bucket_id, name, metadata) values ($1, $2, $3)", [bucket, name, { size: 10 }]),
  );
}

async function orphans(grace = "2 days") {
  return db.asServiceRole(async (tx) => {
    const res = await tx.query<{ bucket_id: string; name: string }>(
      "select bucket_id, name from public.list_orphan_storage_objects($1::interval, 1000) order by bucket_id, name",
      [grace],
    );
    return res.rows;
  });
}

describe("storage quota policies", () => {
  it("blocks attachment uploads once the owner's folder holds the byte cap", async () => {
    const userId = await db.createUser();
    const other = await db.createUser();
    await userInsert(userId, "attachments", `${userId}/${randomUUID()}`);
    await seedObjects("attachments", Array.from({ length: 44 }, () => `${userId}/${randomUUID()}`), OBJECT_BYTES);
    await expect(userInsert(userId, "attachments", `${userId}/${randomUUID()}`)).rejects.toThrow(/row-level security/);
    await userInsert(other, "attachments", `${other}/${randomUUID()}`);
    await userInsert(userId, "shares", `${userId}/${randomUUID()}/bundle`);
  });

  it("blocks share uploads once the owner's share folders hold the byte cap", async () => {
    const userId = await db.createUser();
    const share = randomUUID();
    await seedObjects("shares", Array.from({ length: 41 }, (_, i) => `${userId}/${share}/f${i}`), OBJECT_BYTES);
    await expect(userInsert(userId, "shares", `${userId}/${randomUUID()}/bundle`)).rejects.toThrow(/row-level security/);
    await userInsert(userId, "attachments", `${userId}/${randomUUID()}`);
  });

  it("caps the number of objects even when sizes are missing", async () => {
    const userId = await db.createUser();
    const share = randomUUID();
    await seedObjects("shares", Array.from({ length: 2000 }, (_, i) => `${userId}/${share}/o${i}`), null);
    await expect(userInsert(userId, "shares", `${userId}/${share}/next`)).rejects.toThrow(/row-level security/);
  });

  it("is callable only through the policies for the signed-in user", async () => {
    const userId = await db.createUser();
    const anonCall = db.asAnon((tx) => tx.query("select public.vault_storage_has_room('attachments')"));
    await expect(anonCall).rejects.toThrow(/permission denied/);
    const own = await db.asUser(userId, (tx) =>
      tx.query<{ ok: boolean; bad: boolean }>(
        "select public.vault_storage_has_room('attachments') as ok, public.vault_storage_has_room('elsewhere') as bad",
      ),
    );
    expect(own.rows[0]).toEqual({ ok: true, bad: false });
  });
});

describe("orphan storage listing", () => {
  it("lists old objects without an owning row and keeps owned or recent ones", async () => {
    const userId = await db.createUser();
    const kept = randomUUID();
    const orphanAttachment = randomUUID();
    const liveShare = randomUUID();
    const goneShare = randomUUID();
    await db.asUser(userId, async (tx) => {
      await tx.query(
        "insert into public.attachments (id, user_id, size_bytes, sha256, wrapped_key) values ($1, $2, 10, $3, $4)",
        [kept, userId, sha256Hex(), envelope()],
      );
    });
    await db.asServiceRole((tx) =>
      tx.query("insert into public.shares (id, user_id, token_hash, expires_at) values ($1, $2, $3, $4)", [
        liveShare,
        userId,
        tokenHash(),
        hoursFromNow(24),
      ]),
    );
    const old = "now() - interval '3 days'";
    await seedObjects("attachments", [`${userId}/${kept}`, `${userId}/${orphanAttachment}`, `${userId}/x/y`], 10, old);
    await seedObjects("attachments", [`${userId}/${randomUUID()}`], 10);
    await seedObjects("shares", [`${userId}/${liveShare}/bundle`, `${userId}/${goneShare}/bundle`, `${userId}/${liveShare}/a/b`], 10, old);

    const listed = (await orphans()).filter((row) => row.name.startsWith(userId));
    const key = (row: { bucket_id: string; name: string }) => `${row.bucket_id}:${row.name}`;
    expect(listed.map(key).sort()).toEqual(
      [
        `attachments:${userId}/${orphanAttachment}`,
        `attachments:${userId}/x/y`,
        `shares:${userId}/${goneShare}/bundle`,
        `shares:${userId}/${liveShare}/a/b`,
      ].sort(),
    );
  });

  it("rejects a too-short grace period and is service-role only", async () => {
    await expect(orphans("5 minutes")).rejects.toThrow(/VAULT_PURGE_INVALID_AGE/);
    const userId = await db.createUser();
    await expect(
      db.asUser(userId, (tx) => tx.query("select * from public.list_orphan_storage_objects()")),
    ).rejects.toThrow(/permission denied/);
  });
});
