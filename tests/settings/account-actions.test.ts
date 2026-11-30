import { describe, expect, it, vi } from "vitest";
import { AccountAdminError, purgeUserStorage, type AccountAdmin, type StorageEntry, type UserBucket } from "@/app/(app)/settings/_lib/account-admin";
import {
  REAUTH_LIMIT,
  runChangeAccountPassword,
  runDeleteAccount,
  type AccountDeps,
} from "@/app/(app)/settings/_lib/account-actions";
import { ACCOUNT_MESSAGES, changeAccountPasswordSchema, deleteAccountSchema } from "@/app/(app)/settings/_lib/account-schemas";

const USER = { id: "7f0c1f7e-5d7a-4f43-9d6b-0b1a2c3d4e5f", email: "owner@example.com" };

type Tree = Record<string, Record<string, string[]>>;

function fakeAdmin(tree: Tree, options: { failRemove?: boolean; failDelete?: boolean; allow?: boolean } = {}) {
  const removed: Record<string, string[]> = { attachments: [], shares: [] };
  const deletedUsers: string[] = [];
  const rateKeys: string[] = [];
  const admin: AccountAdmin = {
    async listObjects(bucket: UserBucket, prefix: string, offset: number, limit: number): Promise<StorageEntry[]> {
      const entries = (tree[bucket]?.[prefix] ?? []).map((name) => ({
        name: name.replace(/\/$/, ""),
        isFolder: name.endsWith("/"),
      }));
      return entries.slice(offset, offset + limit);
    },
    async removeObjects(bucket, paths) {
      if (options.failRemove) throw new AccountAdminError("storage");
      removed[bucket].push(...paths);
      for (const path of paths) {
        const cut = path.lastIndexOf("/");
        const folder = tree[bucket]?.[path.slice(0, cut)];
        const index = folder?.indexOf(path.slice(cut + 1)) ?? -1;
        if (folder && index >= 0) folder.splice(index, 1);
      }
    },
    async deleteUser(id) {
      if (options.failDelete) throw new AccountAdminError("delete_user");
      deletedUsers.push(id);
    },
    async rateLimit(key) {
      rateKeys.push(key);
      return options.allow ?? true;
    },
  };
  return { admin, removed, deletedUsers, rateKeys };
}

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

function deps(overrides: Partial<AccountDeps> = {}, admin = fakeAdmin({}).admin) {
  const calls = { updatePassword: [] as string[], revokeAll: 0, signOutLocal: 0, events: [] as string[], order: [] as string[] };
  const value: AccountDeps = {
    currentUser: async () => USER,
    verifyPassword: async (_email, password) => (password === "Current-Pass-123" ? "ok" : "wrong"),
    admin: () => admin,
    updatePassword: async (_id, password) => {
      calls.updatePassword.push(password);
      calls.order.push("update");
      return "ok";
    },
    recordEvent: async (kind) => {
      calls.events.push(kind);
      calls.order.push(`event:${kind}`);
    },
    revokeAllSessions: async () => {
      calls.revokeAll++;
      calls.order.push("revoke");
      return true;
    },
    signOutLocal: async () => {
      calls.signOutLocal++;
      calls.order.push("local");
    },
    ...overrides,
  };
  return { deps: value, calls };
}

describe("account schemas", () => {
  it("requires matching, different, long enough passwords", () => {
    expect(changeAccountPasswordSchema.safeParse({ currentPassword: "x", password: "short", confirmPassword: "short" }).success).toBe(false);
    expect(
      changeAccountPasswordSchema.safeParse({ currentPassword: "Same-Password-1", password: "Same-Password-1", confirmPassword: "Same-Password-1" }).success,
    ).toBe(false);
    expect(
      changeAccountPasswordSchema.safeParse({ currentPassword: "Old-Password-1", password: "New-Password-12", confirmPassword: "New-Password-13" }).success,
    ).toBe(false);
    expect(
      changeAccountPasswordSchema.safeParse({ currentPassword: "Old-Password-1", password: "New-Password-12", confirmPassword: "New-Password-12" }).success,
    ).toBe(true);
  });

  it("rejects passwords over the bcrypt byte limit", () => {
    const long = "é".repeat(40);
    expect(changeAccountPasswordSchema.safeParse({ currentPassword: "a", password: long, confirmPassword: long }).success).toBe(false);
  });

  it("requires the exact DELETE confirmation", () => {
    expect(deleteAccountSchema.safeParse({ password: "p", confirmation: "delete" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ password: "p", confirmation: "DELET" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ password: "", confirmation: "DELETE" }).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ password: "p", confirmation: " DELETE " }).success).toBe(true);
  });
});

describe("purgeUserStorage", () => {
  it("removes every file in both buckets, including nested share folders and paged listings", async () => {
    const many = Array.from({ length: 1205 }, (_, index) => `file-${String(index).padStart(4, "0")}`);
    const { admin, removed } = fakeAdmin({
      attachments: { [USER.id]: many },
      shares: { [USER.id]: ["share-a/", "share-b/"], [`${USER.id}/share-a`]: ["bundle.json", "f1"], [`${USER.id}/share-b`]: ["bundle.json"] },
    });
    const count = await purgeUserStorage(admin, USER.id);
    expect(count).toBe(1208);
    expect(removed.attachments).toHaveLength(1205);
    expect(removed.attachments.every((path) => path.startsWith(`${USER.id}/`))).toBe(true);
    expect(removed.shares.sort()).toEqual([`${USER.id}/share-a/bundle.json`, `${USER.id}/share-a/f1`, `${USER.id}/share-b/bundle.json`]);
  });

  it("ignores path-traversal names and refuses non-uuid user ids", async () => {
    const { admin, removed } = fakeAdmin({ attachments: { [USER.id]: ["../evil", "ok"] } });
    await purgeUserStorage(admin, USER.id);
    expect(removed.attachments).toEqual([`${USER.id}/ok`]);
    await expect(purgeUserStorage(admin, "../")).rejects.toBeInstanceOf(AccountAdminError);
  });
});

describe("runDeleteAccount", () => {
  it("validates input before touching anything", async () => {
    const fake = fakeAdmin({});
    const { deps: d } = deps({}, fake.admin);
    const result = await runDeleteAccount(d, form({ password: "Current-Pass-123", confirmation: "nope" }));
    expect(result.status).toBe("error");
    expect(result.fieldErrors?.confirmation).toBeTruthy();
    expect(fake.rateKeys).toHaveLength(0);
    expect(fake.deletedUsers).toHaveLength(0);
  });

  it("rejects a wrong password without deleting", async () => {
    const fake = fakeAdmin({});
    const { deps: d } = deps({}, fake.admin);
    const result = await runDeleteAccount(d, form({ password: "wrong", confirmation: "DELETE" }));
    expect(result).toEqual({ status: "error", message: ACCOUNT_MESSAGES.wrongPassword, fieldErrors: { password: ACCOUNT_MESSAGES.wrongPassword } });
    expect(fake.deletedUsers).toHaveLength(0);
    expect(fake.rateKeys).toEqual([`account-reauth:${USER.id}`]);
  });

  it("is rate limited before the password is checked", async () => {
    const fake = fakeAdmin({}, { allow: false });
    const verify = vi.fn(async () => "ok" as const);
    const { deps: d } = deps({ verifyPassword: verify }, fake.admin);
    const result = await runDeleteAccount(d, form({ password: "Current-Pass-123", confirmation: "DELETE" }));
    expect(result.message).toBe(ACCOUNT_MESSAGES.rateLimited);
    expect(verify).not.toHaveBeenCalled();
    expect(REAUTH_LIMIT.max).toBeGreaterThan(0);
  });

  it("deletes storage, then the user, then clears the session", async () => {
    const fake = fakeAdmin({ attachments: { [USER.id]: ["a1"] }, shares: { [USER.id]: [] } });
    const { deps: d, calls } = deps({}, fake.admin);
    const result = await runDeleteAccount(d, form({ password: "Current-Pass-123", confirmation: "DELETE" }));
    expect(result).toEqual({ status: "success" });
    expect(fake.removed.attachments).toEqual([`${USER.id}/a1`]);
    expect(fake.deletedUsers).toEqual([USER.id]);
    expect(calls.signOutLocal).toBe(1);
  });

  it("sweeps storage again after the user is deleted to catch in-flight uploads", async () => {
    const fake = fakeAdmin({ attachments: { [USER.id]: ["a1"] }, shares: { [USER.id]: [] } });
    const deleteUser = fake.admin.deleteUser;
    fake.admin.deleteUser = async (id) => {
      fake.admin.listObjects = ((list) => async (bucket, prefix, offset, limit) =>
        bucket === "attachments" && prefix === USER.id && offset === 0 ? [{ name: "late", isFolder: false }] : list(bucket, prefix, offset, limit))(
        fake.admin.listObjects,
      );
      await deleteUser(id);
    };
    const { deps: d } = deps({}, fake.admin);
    const result = await runDeleteAccount(d, form({ password: "Current-Pass-123", confirmation: "DELETE" }));
    expect(result).toEqual({ status: "success" });
    expect(fake.removed.attachments).toEqual([`${USER.id}/a1`, `${USER.id}/late`]);
  });

  it("keeps the account when storage cleanup fails", async () => {
    const fake = fakeAdmin({ attachments: { [USER.id]: ["a1"] } }, { failRemove: true });
    const { deps: d } = deps({}, fake.admin);
    const result = await runDeleteAccount(d, form({ password: "Current-Pass-123", confirmation: "DELETE" }));
    expect(result.message).toBe(ACCOUNT_MESSAGES.storageCleanupFailed);
    expect(fake.deletedUsers).toHaveLength(0);
  });

  it("reports a failed user deletion", async () => {
    const fake = fakeAdmin({}, { failDelete: true });
    const { deps: d, calls } = deps({}, fake.admin);
    const result = await runDeleteAccount(d, form({ password: "Current-Pass-123", confirmation: "DELETE" }));
    expect(result.message).toBe(ACCOUNT_MESSAGES.deleteFailed);
    expect(calls.signOutLocal).toBe(0);
  });

  it("requires a session", async () => {
    const { deps: d } = deps({ currentUser: async () => null });
    const result = await runDeleteAccount(d, form({ password: "Current-Pass-123", confirmation: "DELETE" }));
    expect(result.message).toBe(ACCOUNT_MESSAGES.signedOut);
  });
});

describe("runChangeAccountPassword", () => {
  const valid = { currentPassword: "Current-Pass-123", password: "Brand-New-Pass-9", confirmPassword: "Brand-New-Pass-9" };

  it("verifies, updates, records the event, then revokes every session including this one", async () => {
    const { deps: d, calls } = deps();
    const result = await runChangeAccountPassword(d, form(valid));
    expect(result).toEqual({ status: "success", message: ACCOUNT_MESSAGES.passwordUpdated });
    expect(calls.updatePassword).toEqual(["Brand-New-Pass-9"]);
    expect(calls.events).toEqual(["account_password_changed"]);
    expect(calls.order).toEqual(["update", "event:account_password_changed", "revoke", "local"]);
  });

  it("reports a failed revocation explicitly and keeps this session for a retry", async () => {
    const { deps: d, calls } = deps({ revokeAllSessions: async () => false });
    const result = await runChangeAccountPassword(d, form(valid));
    expect(result).toEqual({ status: "error", code: "revocation_failed", message: ACCOUNT_MESSAGES.revocationFailed });
    expect(calls.updatePassword).toHaveLength(1);
    expect(calls.signOutLocal).toBe(0);
  });

  it("treats a throwing revocation as failed and a failed event log as non-fatal", async () => {
    const { deps: d } = deps({
      recordEvent: async () => {
        throw new Error("log down");
      },
      revokeAllSessions: async () => {
        throw new Error("network");
      },
    });
    expect((await runChangeAccountPassword(d, form(valid))).code).toBe("revocation_failed");
    const ok = deps({
      recordEvent: async () => {
        throw new Error("log down");
      },
    });
    expect((await runChangeAccountPassword(ok.deps, form(valid))).status).toBe("success");
    expect(ok.calls.revokeAll).toBe(1);
  });

  it("maps a wrong current password to the current password field", async () => {
    const { deps: d, calls } = deps();
    const result = await runChangeAccountPassword(d, form({ ...valid, currentPassword: "nope" }));
    expect(result.fieldErrors).toEqual({ currentPassword: ACCOUNT_MESSAGES.wrongPassword });
    expect(calls.updatePassword).toHaveLength(0);
    expect(calls.revokeAll).toBe(0);
  });

  it("surfaces weak passwords and outages without signing out", async () => {
    const weak = deps({ updatePassword: async () => "weak" });
    expect((await runChangeAccountPassword(weak.deps, form(valid))).fieldErrors?.password).toBeTruthy();
    expect(weak.calls.revokeAll).toBe(0);
    expect(weak.calls.events).toHaveLength(0);
    const down = deps({ verifyPassword: async () => "unavailable" });
    expect((await runChangeAccountPassword(down.deps, form(valid))).message).toBe(ACCOUNT_MESSAGES.unavailable);
    const failedUpdate = deps({ updatePassword: async () => "unavailable" });
    expect((await runChangeAccountPassword(failedUpdate.deps, form(valid))).message).toBe(ACCOUNT_MESSAGES.unavailable);
    expect(failedUpdate.calls.revokeAll).toBe(0);
  });

  it("requires a live session before touching the password", async () => {
    const { deps: d, calls } = deps({ currentUser: async () => null });
    expect((await runChangeAccountPassword(d, form(valid))).message).toBe(ACCOUNT_MESSAGES.signedOut);
    expect(calls.updatePassword).toHaveLength(0);
  });
});
