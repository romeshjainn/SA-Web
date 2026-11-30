import "fake-indexeddb/auto";
import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { openLocalDb } from "@/lib/sync/local-db";

describe("pending attachment deletes in the local database", () => {
  it("persists valid ids, survives clearing the offline mirror, and clears when empty", async () => {
    const db = openLocalDb(randomUUID());
    const first = randomUUID();
    const second = randomUUID();
    expect(await db.getPendingAttachmentDeletes()).toEqual([]);

    await db.setPendingAttachmentDeletes([first, second, first, "not-a-uuid"]);
    expect(await db.getPendingAttachmentDeletes()).toEqual([first, second]);

    await db.clearMirror();
    expect(await db.getPendingAttachmentDeletes()).toEqual([first, second]);

    await db.setPendingAttachmentDeletes([]);
    expect(await db.getPendingAttachmentDeletes()).toEqual([]);
    await db.destroy();
  });
});
