import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { VAULT_COLLECTIONS } from "@/lib/sync/schema";
import { createTestDb, type TestDb } from "./harness";
import { envelope } from "./fixtures";

let db: TestDb;
let userId: string;

beforeAll(async () => {
  db = await createTestDb();
  userId = await db.createUser();
});

afterAll(async () => {
  await db.close();
});

const insert = (id: string, collection: string) =>
  db.asUser(userId, (tx) =>
    tx.query<{ r: { status: string } }>("select public.vault_upsert_item($1, $2, $3, 0, false, now()) as r", [id, collection, envelope()])
  );

describe("reminders collection", () => {
  it("is accepted alongside every collection the client can send", async () => {
    expect(VAULT_COLLECTIONS).toContain("reminders");
    for (const collection of VAULT_COLLECTIONS) {
      const result = await insert(`item-${collection}`, collection);
      expect(result.rows[0].r.status).toBe("ok");
    }
  });

  it("still rejects unknown collections", async () => {
    await expect(insert("item-x", "unknown")).rejects.toThrow();
  });
});
