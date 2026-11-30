import { describe, expect, it } from "vitest";
import type { DevicesClient } from "@/components/account/device-registry";
import { registerDevice, rotateDeviceId, DEVICE_ID_KEY_PREFIX } from "@/components/account/device-registry";
import {
  listSecurityEvents,
  listSessions,
  recordDeviceRemoved,
  revokeAllSessions,
  revokeOtherSessions,
  revokeSession,
  SessionsError,
  type SessionsClient,
} from "@/components/account/sessions-api";
import { fakeClient } from "./fake-client";

const CURRENT = "0b7f6c1e-3a2d-4e5f-8a9b-1c2d3e4f5a6b";
const OTHER = "11111111-2222-4333-8444-555555555555";
const USER = "7f0c1f7e-5d7a-4f43-9d6b-0b1a2c3d4e5f";
const REVOKED = { code: "42501", message: "VAULT_SESSION_REVOKED" };

const asClient = (client: unknown) => client as SessionsClient;

describe("listing", () => {
  it("returns sessions and the latest security events", async () => {
    const { client, calls } = fakeClient({ rpc: { list_my_sessions: { data: [{ id: CURRENT }], error: null } } });
    expect(await listSessions(asClient(client))).toEqual([{ id: CURRENT }]);
    await listSecurityEvents(asClient(client));
    const events = calls.find((call) => call.kind === "from" && call.table === "security_events");
    expect(events?.kind === "from" && events.ops).toEqual([
      ["select", "id,kind,at,device,approx_location,session_id"],
      ["order", "at", { ascending: false }],
      ["limit", 20],
    ]);
  });

  it("maps a revoked session to a distinct error", async () => {
    const revoked = fakeClient({ rpc: { list_my_sessions: { error: REVOKED } } });
    await expect(listSessions(asClient(revoked.client))).rejects.toMatchObject({ code: "revoked" });
    const down = fakeClient({ rpc: { list_my_sessions: { error: { message: "fetch failed" } } } });
    const error = await listSessions(asClient(down.client)).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(SessionsError);
    expect((error as SessionsError).code).toBe("failed");
  });
});

describe("revoking", () => {
  it("revokes one session and marks its device revoked", async () => {
    const { client, calls } = fakeClient({ rpc: { revoke_my_session: { data: true, error: null } } });
    expect(await revokeSession(asClient(client), OTHER)).toBe(true);
    expect(calls[0]).toEqual({ kind: "rpc", name: "revoke_my_session", args: { p_session_id: OTHER } });
    const update = calls[1];
    expect(update.kind === "from" && update.table).toBe("devices");
    expect(update.kind === "from" && update.ops.map(([method]) => method)).toEqual(["update", "is", "eq"]);
    expect(update.kind === "from" && update.ops[2]).toEqual(["eq", "session_id", OTHER]);
  });

  it("leaves devices alone when the session was already gone", async () => {
    const { client, calls } = fakeClient({ rpc: { revoke_my_session: { data: false, error: null } } });
    expect(await revokeSession(asClient(client), OTHER)).toBe(false);
    expect(calls).toHaveLength(1);
  });

  it("signs out others and keeps this device's binding", async () => {
    const { client, calls } = fakeClient({ rpc: { revoke_my_other_sessions: { data: 3, error: null } } });
    expect(await revokeOtherSessions(asClient(client), CURRENT)).toBe(3);
    const update = calls[1];
    expect(update.kind === "from" && update.ops.slice(1)).toEqual([
      ["is", "revoked_at", null],
      ["not", "session_id", "is", null],
      ["neq", "session_id", CURRENT],
    ]);
  });

  it("marks other devices before revoking every session, because the current token dies with it", async () => {
    const { client, calls } = fakeClient({ rpc: { revoke_all_my_sessions: { data: 2, error: null } } });
    expect(await revokeAllSessions(asClient(client), CURRENT)).toBe(2);
    expect(calls.map((call) => call.kind)).toEqual(["from", "rpc"]);
  });

  it("surfaces revoke failures and still reports a device-marking failure as success", async () => {
    const failing = fakeClient({ rpc: { revoke_all_my_sessions: { error: { message: "boom" } } } });
    await expect(revokeAllSessions(asClient(failing.client), CURRENT)).rejects.toMatchObject({ code: "failed" });
    const devicesDown = fakeClient({
      rpc: { revoke_my_session: { data: true, error: null } },
      from: () => {
        throw new Error("network");
      },
    });
    expect(await revokeSession(asClient(devicesDown.client), OTHER)).toBe(true);
  });

  it("records removed devices through the client event RPC", async () => {
    const { client, calls } = fakeClient();
    await recordDeviceRemoved(asClient(client), "x".repeat(80));
    expect(calls[0]).toEqual({ kind: "rpc", name: "record_security_event", args: { p_kind: "device_removed", p_device: "x".repeat(64) } });
  });
});

describe("registerDevice", () => {
  function memoryStorage(initial: Record<string, string> = {}) {
    const map = new Map(Object.entries(initial));
    return {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => void map.set(key, value),
      removeItem: (key: string) => void map.delete(key),
      map,
    };
  }

  it("binds the row to the current session", async () => {
    const { client, calls } = fakeClient();
    const id = await registerDevice(client as unknown as DevicesClient, { id: "d", userId: USER, label: "Chrome on Windows", offlineEnabled: false, sessionId: CURRENT });
    expect(id).toBe("d");
    const bind = calls[1];
    expect(bind.kind === "from" && bind.ops).toEqual([
      ["update", { session_id: CURRENT }],
      ["eq", "id", "d"],
      ["or", `session_id.is.null,session_id.neq.${CURRENT}`],
    ]);
  });

  it("never interpolates a malformed session id", async () => {
    const { client, calls } = fakeClient();
    await registerDevice(client as unknown as DevicesClient, { id: "d", userId: USER, label: "x", offlineEnabled: false, sessionId: "a,b.eq.1" });
    expect(calls).toHaveLength(1);
  });

  it("registers a new device id when the old row was revoked", async () => {
    let first = true;
    const { client, calls } = fakeClient({
      from: (_table, ops) => {
        if (ops[0]?.[0] === "upsert" && first) {
          first = false;
          return { error: { code: "22023", message: "VAULT_DEVICE_REVOKED" } };
        }
        return { error: null };
      },
    });
    const id = await registerDevice(client as unknown as DevicesClient, {
      id: "old",
      userId: USER,
      label: "x",
      offlineEnabled: false,
      rotate: () => "fresh",
    });
    expect(id).toBe("fresh");
    const second = calls[1];
    expect(second.kind === "from" && (second.ops[0][1] as { id: string }).id).toBe("fresh");
  });

  it("rotates the stored id", () => {
    const storage = memoryStorage({ [`${DEVICE_ID_KEY_PREFIX}${USER}`]: OTHER });
    expect(rotateDeviceId(USER, storage, () => CURRENT)).toBe(CURRENT);
    expect(storage.map.get(`${DEVICE_ID_KEY_PREFIX}${USER}`)).toBe(CURRENT);
  });
});
