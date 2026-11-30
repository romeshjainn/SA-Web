import { describe, expect, it, vi } from "vitest";
import { isVaultSessionError } from "@/lib/vault/errors";
import { createVaultSessionController, type LockChannel } from "@/lib/vault/session-controller";
import { keyringChange, type LockReason } from "@/lib/vault/session-core";
import {
  NEW_PASSWORD,
  PASSWORD,
  USER_ID,
  createMemoryCache,
  createMemoryRepo,
  decryptProbe,
  encryptProbe,
  makeCore,
  MemoryStorage,
  type MemoryRepo,
} from "./fixtures";

const THIRD_PASSWORD = "Third-Password-55#";

async function codeOf(promise: Promise<unknown>) {
  try {
    await promise;
  } catch (error) {
    if (isVaultSessionError(error)) return error.code;
    throw error;
  }
  return "resolved";
}

async function setUpVault() {
  const ctx = makeCore();
  await ctx.core.load();
  const { recoveryKey } = await ctx.core.setup(PASSWORD);
  return { ...ctx, recoveryKey };
}

async function unlockedDevice(repo: MemoryRepo, extra: Parameters<typeof makeCore>[0] = {}) {
  const ctx = makeCore({ repo, storage: new MemoryStorage(), ...extra });
  await ctx.core.load();
  await ctx.core.unlock(PASSWORD);
  return ctx;
}

describe("master password change", () => {
  it("re-wraps without re-encrypting, bumps the epoch, locks this session and only the new password unlocks", async () => {
    let now = 1_000_000;
    const { core, repo } = makeCore({ now: () => now });
    await core.load();
    await core.setup(PASSWORD);
    const probe = await encryptProbe(core.getVaultKey());
    const onLock = vi.fn();
    core.onLock(onLock);
    const before = structuredClone(repo.record!);

    await core.changeMasterPassword(PASSWORD, NEW_PASSWORD);

    expect(repo.record!.unlockEpoch).toBe((before.unlockEpoch ?? 1) + 1);
    expect(repo.record!.keyVersion).toBe(before.keyVersion);
    expect(repo.calls.update).toBe(1);
    expect(onLock).toHaveBeenCalledWith("password_changed");
    expect(core.getState()).toMatchObject({ status: "locked", lockNotice: "password_changed" });
    expect(() => core.getVaultKey()).toThrow();

    expect(await codeOf(core.unlock(PASSWORD))).toBe("wrong_password");
    now += 1000;
    await core.unlock(NEW_PASSWORD);
    expect(core.getState()).toMatchObject({ status: "unlocked", lockNotice: null });
    expect(await decryptProbe(core.getVaultKey(), probe)).toBe("probe");
  });

  it("reports progress in order and records a security event", async () => {
    const recordEvent = vi.fn();
    const ctx = makeCore({ recordEvent });
    await ctx.core.load();
    await ctx.core.setup(PASSWORD);
    const steps: string[] = [];
    await ctx.core.changeMasterPassword(PASSWORD, NEW_PASSWORD, { onProgress: (step) => steps.push(step) });
    expect(steps).toEqual(["verifying", "encrypting", "saving"]);
    expect(recordEvent).toHaveBeenCalledWith("master_password_changed");
  });

  it("does not record an event or lock when the current password is wrong", async () => {
    const recordEvent = vi.fn();
    const ctx = makeCore({ recordEvent });
    await ctx.core.load();
    await ctx.core.setup(PASSWORD);
    const steps: string[] = [];
    expect(await codeOf(ctx.core.changeMasterPassword("Wrong-Password-99!", NEW_PASSWORD, { onProgress: (s) => steps.push(s) }))).toBe(
      "wrong_password",
    );
    expect(steps).toEqual(["verifying"]);
    expect(recordEvent).not.toHaveBeenCalled();
    expect(ctx.core.getState().status).toBe("unlocked");
  });

  it("keeps the recovery key valid after a password change", async () => {
    const { core, repo, recoveryKey } = await setUpVault();
    await core.changeMasterPassword(PASSWORD, NEW_PASSWORD);
    const locked = makeCore({ repo });
    await locked.core.load();
    await locked.core.unlockWithRecovery(recoveryKey, THIRD_PASSWORD);
    expect(locked.core.getState().status).toBe("unlocked");
  });

  it("replaces the cached keyring so the old password can't unlock offline afterwards", async () => {
    const { repo } = await setUpVault();
    const cache = createMemoryCache();
    const device = await unlockedDevice(repo, { cache, isOfflineEnabled: () => true });
    const old = structuredClone(cache.map.get(USER_ID)!);
    await device.core.changeMasterPassword(PASSWORD, NEW_PASSWORD);
    const cached = cache.map.get(USER_ID)!;
    expect(keyringChange(old, cached)).toBe("password");
    expect(cached).toEqual(repo.record);

    repo.offline = true;
    const offline = makeCore({ repo, cache, isOfflineEnabled: () => true, isOffline: () => true });
    await offline.core.load();
    expect(offline.core.getState().keyringSource).toBe("cache");
    expect(await codeOf(offline.core.unlock(PASSWORD))).toBe("wrong_password");
  });

  it("succeeds when the server committed but the response was lost", async () => {
    const { core, repo } = await setUpVault();
    repo.dropUpdateResponse = true;
    await core.changeMasterPassword(PASSWORD, NEW_PASSWORD);
    expect(core.getState()).toMatchObject({ status: "locked", lockNotice: "password_changed" });
    repo.dropUpdateResponse = false;
    const other = makeCore({ repo });
    await other.core.load();
    await other.core.unlock(NEW_PASSWORD);
    expect(other.core.getState().status).toBe("unlocked");
  });

  it("leaves everything usable when the write never reached the server", async () => {
    const { core, repo } = await setUpVault();
    const before = structuredClone(repo.record);
    repo.offline = true;
    expect(await codeOf(core.changeMasterPassword(PASSWORD, NEW_PASSWORD))).toBe("network");
    expect(repo.record).toEqual(before);
    expect(core.getState().status).toBe("unlocked");
    repo.offline = false;
    await core.changeMasterPassword(PASSWORD, NEW_PASSWORD);
    expect(core.getState().status).toBe("locked");
  });

  it("refuses a concurrent change instead of overwriting it, then locks the losing device", async () => {
    const { core, repo } = await setUpVault();
    const winner = await unlockedDevice(repo);
    await winner.core.changeMasterPassword(PASSWORD, NEW_PASSWORD);
    const stored = structuredClone(repo.record);
    expect(await codeOf(core.changeMasterPassword(PASSWORD, THIRD_PASSWORD))).toBe("conflict");
    expect(repo.record).toEqual(stored);
    await vi.waitFor(() => expect(core.getState()).toMatchObject({ status: "locked", lockNotice: "password_changed_elsewhere" }));
    expect(await codeOf(core.unlock(THIRD_PASSWORD))).toBe("wrong_password");
  });

  it("refuses to change while unlocked from offline keys and offline", async () => {
    const { repo } = await setUpVault();
    const cache = createMemoryCache();
    await cache.put(USER_ID, repo.record!);
    repo.offline = true;
    const ctx = makeCore({ repo, cache, isOfflineEnabled: () => true, isOffline: () => true });
    await ctx.core.load();
    await ctx.core.unlock(PASSWORD);
    const steps: string[] = [];
    expect(await codeOf(ctx.core.changeMasterPassword(PASSWORD, NEW_PASSWORD, { onProgress: (s) => steps.push(s) }))).toBe("offline");
    expect(steps).toEqual([]);
  });
});

describe("stale device enforcement", () => {
  it("locks an unlocked device when the keyring epoch changes elsewhere and requires the new password", async () => {
    const { repo } = await setUpVault();
    const cache = createMemoryCache();
    const stale = await unlockedDevice(repo, { cache, isOfflineEnabled: () => true });
    const onLock = vi.fn();
    stale.core.onLock(onLock);
    const changer = await unlockedDevice(repo);
    await changer.core.changeMasterPassword(PASSWORD, NEW_PASSWORD);

    expect(stale.core.getState().status).toBe("unlocked");
    expect(await stale.core.verifyKeyring()).toBe("changed");
    expect(onLock).toHaveBeenCalledWith("key_changed");
    expect(stale.core.getState()).toMatchObject({ status: "locked", lockNotice: "password_changed_elsewhere" });
    expect(() => stale.core.getVaultKey()).toThrow();
    expect(cache.map.get(USER_ID)).toEqual(repo.record);

    expect(await codeOf(stale.core.unlock(PASSWORD))).toBe("wrong_password");
  });

  it("reports current and keeps the session when nothing changed", async () => {
    const { core, repo } = await setUpVault();
    const loads = repo.calls.load;
    const [a, b] = [core.verifyKeyring(), core.verifyKeyring()];
    expect(a).toBe(b);
    expect(await a).toBe("current");
    expect(repo.calls.load).toBe(loads + 1);
    expect(core.getState().status).toBe("unlocked");
  });

  it("is unavailable while offline and keeps the session", async () => {
    const { core, repo } = await setUpVault();
    repo.offline = true;
    expect(await core.verifyKeyring()).toBe("unavailable");
    expect(core.getState().status).toBe("unlocked");
  });

  it("refreshes the keyring before unlocking so a stale lock screen rejects the old password", async () => {
    const { repo } = await setUpVault();
    const lockScreen = makeCore({ repo });
    await lockScreen.core.load();
    const changer = await unlockedDevice(repo);
    await changer.core.changeMasterPassword(PASSWORD, NEW_PASSWORD);

    expect(await codeOf(lockScreen.core.unlock(PASSWORD))).toBe("wrong_password");
    expect(lockScreen.core.getState().lockNotice).toBe("password_changed_elsewhere");
  });

  it("locks other devices after a recovery key regeneration but keeps the regenerating device unlocked", async () => {
    const { core, repo } = await setUpVault();
    const other = await unlockedDevice(repo);
    await core.regenerateRecoveryKey(PASSWORD);
    expect(await core.verifyKeyring()).toBe("current");
    expect(core.getState().status).toBe("unlocked");
    expect(await other.core.verifyKeyring()).toBe("changed");
    expect(other.core.getState()).toMatchObject({ status: "locked", lockNotice: "keys_changed_elsewhere" });
    await other.core.unlock(PASSWORD);
    expect(other.core.getState()).toMatchObject({ status: "unlocked", lockNotice: null });
  });

  it("documents the offline residual: an offline device with the old cached keyring still opens until it reconnects", async () => {
    const { repo } = await setUpVault();
    const cache = createMemoryCache();
    await cache.put(USER_ID, repo.record!);
    const changer = await unlockedDevice(repo);
    await changer.core.changeMasterPassword(PASSWORD, NEW_PASSWORD);

    let offline = true;
    repo.offline = true;
    const device = makeCore({ repo, cache, isOfflineEnabled: () => true, isOffline: () => offline });
    await device.core.load();
    await device.core.unlock(PASSWORD);
    expect(device.core.getState()).toMatchObject({ status: "unlocked", keyringSource: "cache" });

    offline = false;
    repo.offline = false;
    expect(await device.core.verifyKeyring()).toBe("changed");
    expect(device.core.getState()).toMatchObject({ status: "locked", lockNotice: "password_changed_elsewhere" });
    expect(cache.map.get(USER_ID)).toEqual(repo.record);

    offline = true;
    repo.offline = true;
    const later = makeCore({ repo, cache, isOfflineEnabled: () => true, isOffline: () => true });
    await later.core.load();
    expect(await codeOf(later.core.unlock(PASSWORD))).toBe("wrong_password");
  });

  it("ignores a check that raced with this device's own write", async () => {
    const { core, repo } = await setUpVault();
    const originalLoad = repo.load.bind(repo);
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => (release = resolve));
    const before = structuredClone(repo.record);
    repo.load = async (userId) => {
      await gate;
      return before ? structuredClone(before) : originalLoad(userId);
    };
    const check = core.verifyKeyring();
    repo.load = originalLoad;
    await core.regenerateRecoveryKey(PASSWORD);
    release();
    expect(await check).toBe("unavailable");
    expect(core.getState().status).toBe("unlocked");
  });
});

describe("recovery", () => {
  it("rotates the recovery key, bumps the epoch, records the event and locks other devices", async () => {
    const { repo, recoveryKey } = await setUpVault();
    const other = await unlockedDevice(repo);
    const recordEvent = vi.fn();
    const locked = makeCore({ repo, recordEvent });
    await locked.core.load();
    const epochBefore = repo.record!.unlockEpoch!;
    const { recoveryKey: rotated } = await locked.core.unlockWithRecovery(recoveryKey, NEW_PASSWORD);
    expect(rotated).not.toBe(recoveryKey);
    expect(repo.record!.unlockEpoch).toBe(epochBefore + 1);
    expect(recordEvent).toHaveBeenCalledWith("recovery_used");
    expect(locked.core.getState().status).toBe("unlocked");

    expect(await other.core.verifyKeyring()).toBe("changed");
    expect(other.core.getState()).toMatchObject({ status: "locked", lockNotice: "password_changed_elsewhere" });

    const old = makeCore({ repo });
    await old.core.load();
    expect(await codeOf(old.core.unlockWithRecovery(recoveryKey, THIRD_PASSWORD))).toBe("wrong_recovery_key");
  });

  it("records the regeneration event", async () => {
    const recordEvent = vi.fn();
    const ctx = makeCore({ recordEvent });
    await ctx.core.load();
    await ctx.core.setup(PASSWORD);
    await ctx.core.regenerateRecoveryKey(PASSWORD);
    expect(recordEvent).toHaveBeenCalledWith("recovery_key_regenerated");
  });

  it("swallows event recording failures", async () => {
    const ctx = makeCore({ recordEvent: () => Promise.reject(new Error("rpc down")) });
    await ctx.core.load();
    await ctx.core.setup(PASSWORD);
    await expect(ctx.core.regenerateRecoveryKey(PASSWORD)).resolves.toHaveProperty("recoveryKey");
  });
});

describe("revoked sessions and wipe", () => {
  it("reports signed out instead of setup when the session was revoked", async () => {
    const { repo } = await setUpVault();
    const ctx = makeCore({ repo });
    repo.record = null;
    repo.sessionActive = false;
    await ctx.core.load();
    expect(ctx.core.getState()).toMatchObject({ status: "loading", loadError: "signed_out" });
    expect(await codeOf(ctx.core.setup(PASSWORD))).toBe("not_ready");
  });

  it("still offers setup to a live session without a keyring", async () => {
    const ctx = makeCore();
    await ctx.core.load();
    expect(ctx.core.getState().status).toBe("needs-setup");
    expect(ctx.repo.calls.sessionCheck).toBe(1);
  });

  it("locks and wipes an unlocked device whose session was revoked", async () => {
    const { repo } = await setUpVault();
    const cache = createMemoryCache();
    const device = await unlockedDevice(repo, { cache, isOfflineEnabled: () => true });
    expect(cache.map.size).toBe(1);
    repo.record = null;
    repo.sessionActive = false;
    expect(await device.core.verifyKeyring()).toBe("signed_out");
    expect(device.core.getState()).toMatchObject({ status: "loading", loadError: "signed_out", hasRecoveryKey: false });
    expect(cache.map.size).toBe(0);
    expect(() => device.core.getVaultKey()).toThrow();
  });

  it("lockAndWipe clears the key, the in-memory keyring and the cached keyring", async () => {
    const { repo } = await setUpVault();
    const cache = createMemoryCache();
    const device = await unlockedDevice(repo, { cache, isOfflineEnabled: () => true });
    const onLock = vi.fn();
    device.core.onLock(onLock);
    await device.core.lockAndWipe();
    expect(onLock).toHaveBeenCalledWith("signed_out");
    expect(device.core.getState()).toMatchObject({ status: "loading", loadError: "signed_out" });
    expect(cache.map.size).toBe(0);
    expect(await codeOf(device.core.unlock(PASSWORD))).toBe("not_ready");
  });
});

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

async function tabs() {
  const repo = createMemoryRepo();
  const [a, b] = fakeChannelPair();
  const cacheB = createMemoryCache();
  const tabA = createVaultSessionController({ channel: a, createCore: () => makeCore({ repo, storage: new MemoryStorage() }).core });
  const tabB = createVaultSessionController({
    channel: b,
    createCore: () => makeCore({ repo, storage: new MemoryStorage(), cache: cacheB, isOfflineEnabled: () => true }).core,
  });
  tabA.setUser(USER_ID);
  await vi.waitFor(() => expect(tabA.getSnapshot().status).toBe("needs-setup"));
  await tabA.setup(PASSWORD);
  tabB.setUser(USER_ID);
  await vi.waitFor(() => expect(tabB.getSnapshot().status).toBe("locked"));
  await tabB.unlock(PASSWORD);
  return { repo, tabA, tabB, cacheB };
}

describe("cross-tab lock", () => {
  it("a password change in one tab locks the other tab with the change notice", async () => {
    const { tabA, tabB, repo, cacheB } = await tabs();
    await tabA.changeMasterPassword(PASSWORD, NEW_PASSWORD);
    expect(tabB.getSnapshot()).toMatchObject({ status: "locked", lockNotice: "password_changed" });
    await vi.waitFor(() => expect(cacheB.map.get(USER_ID)).toEqual(repo.record));
    expect(await codeOf(tabB.unlock(PASSWORD))).toBe("wrong_password");
  });

  it("signing out in one tab wipes the other tab", async () => {
    const { tabA, tabB, cacheB } = await tabs();
    await tabA.lockAndWipe();
    expect(tabA.getSnapshot()).toMatchObject({ loadError: "signed_out" });
    await vi.waitFor(() => expect(tabB.getSnapshot()).toMatchObject({ status: "loading", loadError: "signed_out" }));
    expect(cacheB.map.size).toBe(0);
    expect(() => tabB.getVaultKey()).toThrow();
  });

  it("a plain lock still locks the other tab without a notice", async () => {
    const { tabA, tabB } = await tabs();
    tabA.lock();
    expect(tabB.getSnapshot()).toMatchObject({ status: "locked", lockNotice: null });
  });

  it("exposes verifyKeyring through the controller", async () => {
    const controller = createVaultSessionController({ createCore: () => makeCore().core });
    expect(await controller.verifyKeyring()).toBe("unavailable");
  });
});
