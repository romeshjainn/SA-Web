import { createClient } from "@supabase/supabase-js";
import { describe, expectTypeOf, it } from "vitest";
import type { Database, MySession, Tables, VaultUpsertResult } from "@/lib/supabase/database.types";

const supabase = createClient<Database>("http://127.0.0.1:54321", "anon-key-for-types", {
  auth: { persistSession: false, autoRefreshToken: false },
});

describe("Database types", () => {
  it("type table selects", () => {
    const query = () => supabase.from("vault_items").select("*").gt("seq", 0).order("seq");
    type Rows = NonNullable<Awaited<ReturnType<typeof query>>["data"]>;
    expectTypeOf<Rows[number]>().toEqualTypeOf<Tables<"vault_items">>();
    expectTypeOf<Rows[number]["seq"]>().toEqualTypeOf<number>();
  });

  it("type rpc calls", () => {
    const call = () =>
      supabase.rpc("vault_upsert_item", {
        p_id: "a",
        p_collection: "notes",
        p_envelope: { v: 1, iv: "x", ct: "y" },
        p_base_revision: 0,
      });
    type Result = NonNullable<Awaited<ReturnType<typeof call>>["data"]>;
    expectTypeOf<Result>().toEqualTypeOf<VaultUpsertResult>();

    const limit = () => supabase.rpc("check_rate_limit", { p_key: "k", p_max: 1, p_window_seconds: 60 });
    expectTypeOf<NonNullable<Awaited<ReturnType<typeof limit>>["data"]>>().toEqualTypeOf<boolean>();
  });

  it("type session and security RPCs", () => {
    const sessions = () => supabase.rpc("list_my_sessions");
    expectTypeOf<NonNullable<Awaited<ReturnType<typeof sessions>>["data"]>>().toEqualTypeOf<MySession[]>();
    const revoke = () => supabase.rpc("revoke_my_session", { p_session_id: "00000000-0000-0000-0000-000000000000" });
    expectTypeOf<NonNullable<Awaited<ReturnType<typeof revoke>>["data"]>>().toEqualTypeOf<boolean>();
    const others = () => supabase.rpc("revoke_my_other_sessions");
    expectTypeOf<NonNullable<Awaited<ReturnType<typeof others>>["data"]>>().toEqualTypeOf<number>();
    const active = () => supabase.rpc("vault_session_active");
    expectTypeOf<NonNullable<Awaited<ReturnType<typeof active>>["data"]>>().toEqualTypeOf<boolean>();
    const record = () => supabase.rpc("record_security_event", { p_kind: "backup_exported", p_device: "Chrome on Windows" });
    expectTypeOf<NonNullable<Awaited<ReturnType<typeof record>>["data"]>>().toEqualTypeOf<boolean>();
    // @ts-expect-error server-observed kinds cannot be recorded by clients
    supabase.rpc("record_security_event", { p_kind: "signed_in" });
    const epoch = () => supabase.from("vault_keyring").select("unlock_epoch").single();
    expectTypeOf<NonNullable<Awaited<ReturnType<typeof epoch>>["data"]>["unlock_epoch"]>().toEqualTypeOf<number>();
  });

  it("restricts writes to client-writable columns", () => {
    const revoke = () => supabase.from("shares").update({ revoked_at: new Date().toISOString() }).eq("id", "x");
    expectTypeOf(revoke).toBeFunction();
    // @ts-expect-error seq is server-owned
    supabase.from("vault_items").update({ seq: 1 });
    // @ts-expect-error unlock_epoch is server-owned
    supabase.from("vault_keyring").update({ unlock_epoch: 2 });
    // @ts-expect-error security events are never updated
    supabase.from("security_events").update({ device: "x" });
  });
});
