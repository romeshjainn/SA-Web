// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { endClientSession, resetEndClientSessionForTests } from "@/components/auth/end-client-session";
import { isSigningOut, loginPathForReason, notifySessionEnded, subscribeSessionEnded } from "@/lib/auth/session-signal";

const USER = "7f0c1f7e-5d7a-4f43-9d6b-0b1a2c3d4e5f";

afterEach(() => resetEndClientSessionForTests());

function setup() {
  const order: string[] = [];
  const supabase = {
    auth: {
      signOut: vi.fn(async () => {
        order.push("signOut");
        return { error: null };
      }),
    },
  };
  const cleanup = vi.fn(async () => {
    order.push("cleanup");
    return { removed: true, keptPendingChanges: 0 };
  });
  const lock = vi.fn(() => order.push("lock"));
  const navigate = vi.fn((path: string) => order.push(`navigate:${path}`));
  return { order, supabase, cleanup, lock, navigate };
}

describe("endClientSession", () => {
  it("locks, wipes local data, clears the local session, then routes to login", async () => {
    const { order, supabase, cleanup, lock, navigate } = setup();
    const ended: string[] = [];
    const unsubscribe = subscribeSessionEnded((reason) => ended.push(reason));
    await endClientSession({ reason: "password-changed", userId: USER, supabase: supabase as never, lock, navigate, cleanup: cleanup as never });
    unsubscribe();
    expect(order).toEqual(["lock", "cleanup", "signOut", "navigate:/login?reset=1"]);
    expect(cleanup).toHaveBeenCalledWith(expect.objectContaining({ userId: USER }));
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(ended).toEqual(["password-changed"]);
    expect(isSigningOut()).toBe(true);
  });

  it("runs once even when several triggers fire together", async () => {
    const { supabase, cleanup, navigate } = setup();
    const options = { reason: "ended" as const, userId: USER, supabase: supabase as never, navigate, cleanup: cleanup as never };
    await Promise.all([endClientSession(options), endClientSession(options), endClientSession({ ...options, reason: "signed-out-everywhere" })]);
    expect(cleanup).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("still routes to login when cleanup or sign-out fail", async () => {
    const { supabase, navigate } = setup();
    supabase.auth.signOut.mockRejectedValueOnce(new Error("offline"));
    const cleanup = vi.fn(async () => {
      throw new Error("idb");
    });
    await endClientSession({ reason: "ended", userId: USER, supabase: supabase as never, navigate, cleanup: cleanup as never, next: "/passwords?id=1" });
    expect(navigate).toHaveBeenCalledWith("/login?session=ended&next=%2Fpasswords%3Fid%3D1");
  });

  it("skips data cleanup without a user", async () => {
    const { supabase, cleanup, navigate } = setup();
    await endClientSession({ reason: "signed-out-everywhere", userId: null, supabase: supabase as never, navigate, cleanup: cleanup as never });
    expect(cleanup).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith("/login?signedOut=all");
  });
});

describe("session signal", () => {
  it("delivers same-tab notifications and sanitises the login path", () => {
    const seen: string[] = [];
    const unsubscribe = subscribeSessionEnded((reason) => seen.push(reason));
    notifySessionEnded("ended", { broadcast: false });
    window.dispatchEvent(new CustomEvent("vault:session-ended", { detail: "bogus" }));
    unsubscribe();
    notifySessionEnded("ended", { broadcast: false });
    expect(seen).toEqual(["ended", "ended"]);
    expect(loginPathForReason("ended", "//evil.example")).toBe("/login?session=ended");
    expect(loginPathForReason("ended", "/login")).toBe("/login?session=ended");
  });
});
