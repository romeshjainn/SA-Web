import "fake-indexeddb/auto";
import { describe, expect, it, vi } from "vitest";
import { generateVaultKey } from "@/lib/crypto/keys";
import { SMS_SYNC } from "@/lib/sms/config";
import { clearSmsState, readSmsState, writeSmsState } from "@/lib/sms/state-store";
import { runSmsSync, SmsSyncStopped } from "@/lib/sms/sync";
import type { SmsMessage, SmsState } from "@/lib/sms/types";
import type { BankAccount, CreditCard } from "@/lib/types";
import { account } from "../relations/fixtures";
import { HOUR, MINUTE, NOW, sms, state } from "./fixtures";

const spend = (amount: number, date = NOW - MINUTE, ref = String(633400000000 + amount)) =>
  sms("VM-HDFCBK", `HDFC Bank: Rs ${amount}.00 debited from a/c **5678 on 01-12-26 to VPA x@y (UPI Ref No ${ref}).`, date);

function setup(inbox: SmsMessage[], saved: SmsState | null = null) {
  const world = {
    inbox,
    saved,
    now: NOW,
    active: true,
    owners: {
      bankAccounts: [account("a1", { balance: 1000, balanceUpdatedOn: new Date(NOW - 2 * HOUR).toISOString() })] as BankAccount[],
      creditCards: [] as CreditCard[],
      debitCards: [],
    },
    read: vi.fn(async ({ since, until, limit }: { since: number; until: number; limit: number }) => {
      const found = world.inbox.filter(({ date }) => date >= since && date <= until).sort((a, b) => a.date - b.date);
      const messages = found.slice(0, limit);
      const hasMore = found.length > limit;
      return { messages, hasMore, next: hasMore ? messages[messages.length - 1].date + 1 : until };
    }),
    write: vi.fn(async (next: SmsState) => void (world.saved = next)),
    run: (config = SMS_SYNC) =>
      runSmsSync({
        reader: { read: world.read },
        readState: async () => world.saved,
        writeState: world.write,
        owners: () => world.owners,
        saveAccount: (next) => void (world.owners.bankAccounts = world.owners.bankAccounts.map((item) => (item.id === next.id ? next : item))),
        saveCard: () => undefined,
        isActive: () => world.active,
        now: () => world.now,
        config,
      }),
  };
  return world;
}

describe("runSmsSync", () => {
  it("reads a bounded window first and only the overlap afterwards", async () => {
    const world = setup([spend(100)]);
    const first = await world.run();
    expect(world.read.mock.calls[0][0].since).toBe(NOW - SMS_SYNC.firstSyncMs);
    expect(first).toMatchObject({ cursor: NOW, lastSyncAt: NOW, processed: 1, updates: 1 });
    expect(world.owners.bankAccounts[0].balance).toBe(900);

    world.now = NOW + 10 * MINUTE;
    const second = await world.run();
    expect(world.read.mock.calls[1][0].since).toBe(NOW - SMS_SYNC.overlapMs);
    expect(second).toMatchObject({ processed: 0, updates: 0 });
    expect(world.owners.bankAccounts[0].balance).toBe(900);
  });

  it("picks up a message inside the overlap that the last run missed", async () => {
    const world = setup([spend(100)]);
    await world.run();
    world.inbox.push(spend(25, NOW - 2 * MINUTE));
    world.now = NOW + MINUTE;
    await world.run();
    expect(world.owners.bankAccounts[0].balance).toBe(875);
  });

  it("does not double-count a duplicate alert or lost sync state", async () => {
    const world = setup([spend(100), spend(100, NOW - 30_000, "633400000100")]);
    await world.run();
    expect(world.owners.bankAccounts[0].balance).toBe(900);
    world.saved = null;
    await world.run();
    expect(world.owners.bankAccounts[0].balance).toBe(900);
  });

  it("pages through a large inbox", async () => {
    const world = setup([1, 2, 3, 4, 5].map((n) => spend(n, NOW - n * 10 * MINUTE)));
    await world.run({ ...SMS_SYNC, pageSize: 2 });
    expect(world.read).toHaveBeenCalledTimes(3);
    expect(world.owners.bankAccounts[0].balance).toBe(985);
  });

  it("does not move the cursor when reading or saving fails", async () => {
    const world = setup([spend(100)], state({ cursor: NOW - HOUR }));
    world.read.mockRejectedValueOnce(new Error("nope"));
    await expect(world.run()).rejects.toThrow("nope");
    expect(world.saved?.cursor).toBe(NOW - HOUR);
    world.write.mockRejectedValueOnce(new Error("disk"));
    await expect(world.run()).rejects.toThrow("disk");
    expect(world.saved?.cursor).toBe(NOW - HOUR);
    await world.run();
    expect(world.owners.bankAccounts[0].balance).toBe(900);
    expect(world.saved?.cursor).toBe(NOW);
  });

  it("changes nothing once the vault locks", async () => {
    const world = setup([spend(100)]);
    world.active = false;
    await expect(world.run()).rejects.toBeInstanceOf(SmsSyncStopped);
    expect(world.owners.bankAccounts[0].balance).toBe(1000);
    expect(world.write).not.toHaveBeenCalled();
  });

  it("recovers when the device clock moves back", async () => {
    const world = setup([spend(100)], state({ cursor: NOW + 10 * HOUR }));
    await world.run();
    expect(world.read.mock.calls[0][0].since).toBe(NOW - SMS_SYNC.overlapMs);
  });

  it("waits for a tracked account before using the inbox", async () => {
    const world = setup([spend(100)]);
    world.owners.bankAccounts = [];
    await world.run();
    expect(world.read).not.toHaveBeenCalled();
    expect(world.write).not.toHaveBeenCalled();
  });

  it("moves money between own accounts without double-counting", async () => {
    const world = setup([
      sms("VM-HDFCBK", "HDFC Bank: Rs 300.00 debited from a/c **5678 on 01-12-26 to a/c XX4321 (UPI Ref No 633400001234).", NOW - 2 * MINUTE),
      sms("VM-ICICIT", "ICICI Bank Acct XX321 is credited with Rs 300.00 on 01-Dec-26 from TEST HOLDER. UPI:633400001234.", NOW - MINUTE),
    ]);
    world.owners.bankAccounts.push(account("a2", { bank: "icici", accountNumber: "000401234321", balance: 50, balanceUpdatedOn: new Date(NOW - HOUR).toISOString() }));
    await world.run();
    expect(world.owners.bankAccounts.map(({ balance }) => balance)).toEqual([700, 350]);
    expect(new Set(world.saved?.records.map(({ transferId }) => transferId)).size).toBe(1);
    expect(world.saved?.records[0].transferId).toBeTruthy();
  });

  it("keeps no SMS text in its state", async () => {
    const world = setup([spend(100)]);
    await world.run();
    expect(JSON.stringify(world.saved)).not.toMatch(/debited|VPA|x@y|HDFC/);
  });
});

describe("state store", () => {
  it("encrypts per user, skips stale writes and clears", async () => {
    const key = await generateVaultKey();
    await writeSmsState("u1", key, state({ cursor: 5 }));
    expect((await readSmsState("u1", key))?.cursor).toBe(5);
    expect(await readSmsState("u2", key)).toBeNull();
    expect(await readSmsState("u1", await generateVaultKey())).toBeNull();
    await writeSmsState("u1", key, state({ cursor: 9 }), () => false);
    expect((await readSmsState("u1", key))?.cursor).toBe(5);
    await clearSmsState("u1");
    expect(await readSmsState("u1", key)).toBeNull();
  });
});
