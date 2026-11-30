import { afterEach, describe, expect, it, vi } from "vitest";
import { masterPasswordIssue } from "@/lib/vault/policy";
import {
  AUTO_LOCK_MINUTES_KEY,
  DEFAULT_LOCK_PREFERENCES,
  HIDE_GRACE_SECONDS_KEY,
  LOCK_ON_HIDE_KEY,
  readLockPreferences,
  setAutoLockMinutes,
  setHideGraceSeconds,
  setLockOnHide,
  subscribeLockPreferences,
} from "@/lib/vault/preferences";
import type { LockReason } from "@/lib/vault/session-core";
import { createVaultSessionController, type LockChannel } from "@/lib/vault/session-controller";
import { createMemoryRepo, makeCore, MemoryStorage, PASSWORD, USER_ID } from "./fixtures";

function fakeChannelPair(): [LockChannel, LockChannel] {
  const listeners: Array<Set<(userId: string, reason: LockReason | null) => void>> = [new Set(), new Set()];
  const make = (self: number): LockChannel => ({
    post: (userId, reason) => listeners[1 - self].forEach((listener) => listener(userId, reason ?? null)),
    subscribe(listener) {
      listeners[self].add(listener);
      return () => listeners[self].delete(listener);
    },
    close: () => listeners[self].clear(),
  });
  return [make(0), make(1)];
}

async function settle(controller: ReturnType<typeof createVaultSessionController>, status: string) {
  await vi.waitFor(() => expect(controller.getSnapshot().status).toBe(status));
}

describe("session controller", () => {
  it("reports signed-out and resolving states without a user", () => {
    const controller = createVaultSessionController({ createCore: () => makeCore().core });
    expect(controller.getSnapshot()).toMatchObject({ status: "loading", loadError: null });
    controller.setUser(null);
    expect(controller.getSnapshot()).toMatchObject({ status: "loading", loadError: "signed_out" });
    expect(() => controller.getVaultKey()).toThrow();
  });

  it("drives setup, lock and unlock and forwards onLock", async () => {
    const repo = createMemoryRepo();
    const controller = createVaultSessionController({ createCore: () => makeCore({ repo }).core });
    const onLock = vi.fn();
    controller.onLock(onLock);
    controller.setUser(USER_ID);
    await settle(controller, "needs-setup");
    await controller.setup(PASSWORD);
    expect(controller.getSnapshot().status).toBe("unlocked");
    controller.lock();
    expect(controller.getSnapshot().status).toBe("locked");
    expect(onLock).toHaveBeenCalledWith("manual");
    await controller.unlock(PASSWORD);
    expect(controller.getVaultKey().extractable).toBe(false);
  });

  it("wipes the key when the user changes or the provider releases", async () => {
    const repo = createMemoryRepo();
    const controller = createVaultSessionController({ createCore: () => makeCore({ repo }).core });
    const onLock = vi.fn();
    controller.onLock(onLock);
    controller.setUser(USER_ID);
    await settle(controller, "needs-setup");
    await controller.setup(PASSWORD);
    controller.setUser(undefined);
    expect(onLock).toHaveBeenCalledWith("disposed");
    expect(controller.getSnapshot().status).toBe("loading");
    expect(() => controller.getVaultKey()).toThrow();
  });

  it("locks other tabs of the same user via the lock channel", async () => {
    const repo = createMemoryRepo();
    const [a, b] = fakeChannelPair();
    const storage = new MemoryStorage();
    const tabA = createVaultSessionController({ channel: a, createCore: () => makeCore({ repo, storage }).core });
    const tabB = createVaultSessionController({ channel: b, createCore: () => makeCore({ repo, storage }).core });
    tabA.setUser(USER_ID);
    await settle(tabA, "needs-setup");
    await tabA.setup(PASSWORD);
    tabB.setUser(USER_ID);
    await settle(tabB, "locked");
    await tabB.unlock(PASSWORD);
    tabA.lock();
    expect(tabB.getSnapshot().status).toBe("locked");
    expect(() => tabB.getVaultKey()).toThrow();
  });
});

describe("lock preferences", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("defaults to a 5 minute auto-lock with lock-on-hide off", () => {
    expect(readLockPreferences(new MemoryStorage())).toEqual(DEFAULT_LOCK_PREFERENCES);
    expect(DEFAULT_LOCK_PREFERENCES).toEqual({ autoLockMinutes: 5, lockOnHide: false, hideGraceSeconds: 30 });
  });

  it("ignores unsupported stored values", () => {
    const storage = new MemoryStorage();
    storage.setItem(AUTO_LOCK_MINUTES_KEY, "100000");
    storage.setItem(HIDE_GRACE_SECONDS_KEY, "abc");
    storage.setItem(LOCK_ON_HIDE_KEY, "yes");
    expect(readLockPreferences(storage)).toEqual(DEFAULT_LOCK_PREFERENCES);
  });

  it("writes to device storage and notifies subscribers", () => {
    const storage = new MemoryStorage();
    vi.stubGlobal("localStorage", storage);
    const listener = vi.fn();
    const off = subscribeLockPreferences(listener);
    setAutoLockMinutes(15);
    setLockOnHide(true);
    setHideGraceSeconds(0);
    expect(readLockPreferences(storage)).toEqual({ autoLockMinutes: 15, lockOnHide: true, hideGraceSeconds: 0 });
    expect(listener).toHaveBeenCalledTimes(3);
    off();
    expect(() => setAutoLockMinutes(7)).toThrow(RangeError);
    expect(() => setHideGraceSeconds(-1)).toThrow(RangeError);
  });
});

describe("master password policy", () => {
  it.each([
    ["", false],
    ["Short1!", false],
    ["alllowercase12", false],
    ["Mixed-Case-42", true],
    ["correct horse battery staple", true],
    ["                ", false],
  ])("%j acceptable: %s", (password, ok) => {
    expect(masterPasswordIssue(password) === null).toBe(ok);
  });

  it("caps length", () => {
    expect(masterPasswordIssue("Aa1!".repeat(300))).not.toBeNull();
  });
});
