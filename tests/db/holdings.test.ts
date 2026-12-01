import { afterAll, beforeAll, describe, expect, it } from "vitest";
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

describe("holdings collection", () => {
  it("is accepted alongside every existing collection", async () => {
    const collections = [
      "documents", "vehicles", "bankAccounts", "debitCards", "creditCards", "credentials",
      "contacts", "notes", "holdings", "shares", "profile", "preferences",
    ];
    for (const collection of collections) {
      const result = await insert(`item-${collection}`, collection);
      expect(result.rows[0].r.status).toBe("ok");
    }
  });

  it("still rejects unknown collections", async () => {
    await expect(insert("item-x", "unknown")).rejects.toThrow();
  });
});
