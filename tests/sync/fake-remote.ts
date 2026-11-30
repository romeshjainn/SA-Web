import type { SyncSupabaseClient } from "@/lib/sync/engine";
import type { VaultCollection } from "@/lib/supabase/database.types";
import type { Envelope } from "@/lib/crypto/types";

export type ServerRow = {
  id: string;
  collection: VaultCollection;
  envelope: Envelope | null;
  revision: number;
  deleted: boolean;
  key_version: number;
  client_updated_at: string | null;
  updated_at: string;
  seq: number;
};

type Failure =
  | { kind: "throw" }
  | { kind: "error"; error: { message: string; code: string }; status: number }
  | { kind: "lose-response" };

type Op = "rpc" | "select";

let envCounter = 0;
export function makeEnvelope(tag = "x"): Envelope {
  envCounter++;
  const ct = `${tag}${envCounter}`.padEnd(32, "A").replace(/[^A-Za-z0-9_-]/g, "A");
  return { v: 1, iv: String(envCounter).padStart(16, "0"), ct };
}

export function isoAt(minutes: number): string {
  return new Date(Date.UTC(2026, 10, 28, 10, minutes, 0)).toISOString();
}

export class FakeRemote {
  rows = new Map<string, ServerRow>();
  revisions: { id: string; revision: number; envelope: Envelope | null; deleted: boolean }[] = [];
  seq = 0;
  calls = { rpc: 0, select: 0, keyring: 0, sessionCheck: 0 };
  keyring: { unlock_epoch: number } | null = { unlock_epoch: 1 };
  sessionActive = true;
  keyringFailure: { message: string; code: string; status: number } | null = null;
  private failures: Record<Op, (Failure | null)[]> = { rpc: [], select: [] };
  realtimeHandlers: (() => void)[] = [];
  removedChannels = 0;
  /** Returns raw server rows as PostgREST would; override to inject malformed data. */
  transformSelect: (rows: unknown[]) => unknown[] = (rows) => rows;

  failNext(op: Op, count: number, failure: Failure = { kind: "throw" }, afterSuccesses = 0) {
    for (let i = 0; i < afterSuccesses; i++) this.failures[op].push(null);
    for (let i = 0; i < count; i++) this.failures[op].push(failure);
  }

  private takeFailure(op: Op): Failure | undefined {
    return this.failures[op].shift() ?? undefined;
  }

  upsert(args: {
    p_id: string;
    p_collection: VaultCollection;
    p_envelope: Envelope | null;
    p_base_revision: number;
    p_deleted?: boolean;
    p_client_updated_at?: string | null;
  }) {
    const deleted = args.p_deleted ?? false;
    const envelope = deleted ? null : args.p_envelope;
    if (args.p_base_revision < 0) throw { message: "VAULT_INVALID_BASE_REVISION", code: "22023" };
    if (!deleted && envelope === null) throw { message: "VAULT_ENVELOPE_REQUIRED", code: "22023" };
    const clientUpdatedAt = args.p_client_updated_at ?? null;
    const result = (row: ServerRow, status: "ok" | "conflict" = "ok") => ({
      status,
      revision: row.revision,
      seq: row.seq,
      server_envelope: row.envelope,
      server_deleted: row.deleted,
      server_client_updated_at: row.client_updated_at,
    });

    const existing = this.rows.get(args.p_id);
    if (!existing) {
      if (args.p_base_revision !== 0) {
        return {
          status: "conflict" as const,
          revision: 0,
          seq: null,
          server_envelope: null,
          server_deleted: null,
          server_client_updated_at: null,
        };
      }
      const row: ServerRow = {
        id: args.p_id,
        collection: args.p_collection,
        envelope,
        revision: 1,
        deleted,
        key_version: 1,
        client_updated_at: clientUpdatedAt,
        updated_at: new Date().toISOString(),
        seq: ++this.seq,
      };
      this.rows.set(row.id, row);
      return result(row);
    }
    if (existing.collection !== args.p_collection) {
      throw { message: "VAULT_COLLECTION_MISMATCH", code: "22023" };
    }
    if (
      (args.p_base_revision === 0 || existing.revision === args.p_base_revision + 1) &&
      JSON.stringify(existing.envelope) === JSON.stringify(envelope) &&
      existing.deleted === deleted
    ) {
      return result(existing);
    }
    if (existing.revision !== args.p_base_revision) return result(existing, "conflict");
    this.revisions.push({
      id: existing.id,
      revision: existing.revision,
      envelope: existing.envelope,
      deleted: existing.deleted,
    });
    const row: ServerRow = {
      ...existing,
      envelope,
      deleted,
      client_updated_at: clientUpdatedAt,
      revision: existing.revision + 1,
      updated_at: new Date().toISOString(),
      seq: ++this.seq,
    };
    this.rows.set(row.id, row);
    return result(row);
  }

  /** Simulates another device writing directly to the server. */
  writeFromOtherDevice(
    id: string,
    collection: VaultCollection,
    opts: { envelope?: Envelope; deleted?: boolean; clientUpdatedAt?: string } = {},
  ) {
    const current = this.rows.get(id);
    return this.upsert({
      p_id: id,
      p_collection: collection,
      p_envelope: opts.deleted ? null : (opts.envelope ?? makeEnvelope("remote")),
      p_base_revision: current?.revision ?? 0,
      p_deleted: opts.deleted ?? false,
      p_client_updated_at: opts.clientUpdatedAt ?? new Date().toISOString(),
    });
  }

  emitRealtime() {
    for (const handler of this.realtimeHandlers) handler();
  }

  client(): SyncSupabaseClient {
    const rpc = async (name: string, args: Parameters<FakeRemote["upsert"]>[0]) => {
      if (name === "vault_session_active") {
        this.calls.sessionCheck++;
        return { data: this.sessionActive, error: null, status: 200 };
      }
      this.calls.rpc++;
      if (!this.sessionActive) {
        return { data: null, error: { message: "VAULT_SESSION_REVOKED", code: "42501" }, status: 403 };
      }
      if (name !== "vault_upsert_item") throw new Error("unknown rpc");
      const failure = this.takeFailure("rpc");
      if (failure?.kind === "throw") throw new TypeError("fetch failed");
      if (failure?.kind === "error") return { data: null, error: failure.error, status: failure.status };
      try {
        const data = this.upsert(structuredClone(args));
        if (failure?.kind === "lose-response") throw new TypeError("fetch failed");
        return { data: structuredClone(data), error: null, status: 200 };
      } catch (error) {
        if (error instanceof TypeError) throw error;
        return { data: null, error, status: 400 };
      }
    };

    const keyringQuery = () => {
      const query = {
        select: () => query,
        eq: () => query,
        maybeSingle: async () => {
          this.calls.keyring++;
          if (this.keyringFailure) {
            const { status, ...error } = this.keyringFailure;
            return { data: null, error, status };
          }
          return { data: this.sessionActive ? structuredClone(this.keyring) : null, error: null, status: 200 };
        },
      };
      return query;
    };

    const from = (table: string) => {
      if (table === "vault_keyring") return keyringQuery();
      if (table !== "vault_items") throw new Error("unknown table");
      const filters: ((row: ServerRow) => boolean)[] = [];
      let limit = Infinity;
      const builder = {
        select: () => builder,
        eq: (col: string, value: unknown) => {
          if (col !== "user_id") filters.push((row) => (row as Record<string, unknown>)[col] === value);
          return builder;
        },
        gt: (col: "seq", value: number) => {
          filters.push((row) => row[col] > value);
          return builder;
        },
        in: (col: "id", values: string[]) => {
          filters.push((row) => values.includes(row[col]));
          return builder;
        },
        order: () => builder,
        limit: (n: number) => {
          limit = n;
          return builder;
        },
        then: (
          resolve: (value: { data: unknown[] | null; error: unknown; status: number }) => void,
          reject: (reason: unknown) => void,
        ) => {
          this.calls.select++;
          const failure = this.takeFailure("select");
          if (failure?.kind === "throw") return reject(new TypeError("fetch failed"));
          if (failure?.kind === "error") return resolve({ data: null, error: failure.error, status: failure.status });
          const rows = [...this.rows.values()]
            .filter((row) => filters.every((f) => f(row)))
            .sort((a, b) => a.seq - b.seq)
            .slice(0, limit);
          resolve({ data: this.transformSelect(structuredClone(rows)), error: null, status: 200 });
        },
      };
      return builder;
    };

    const channel = () => {
      const ch = {
        on: (_type: string, _filter: unknown, handler: () => void) => {
          this.realtimeHandlers.push(handler);
          return ch;
        },
        subscribe: (cb?: (state: string) => void) => {
          cb?.("SUBSCRIBED");
          return ch;
        },
      };
      return ch;
    };

    return {
      rpc,
      from,
      channel,
      removeChannel: async () => {
        this.removedChannels++;
        this.realtimeHandlers = [];
        return "ok";
      },
    } as unknown as SyncSupabaseClient;
  }
}
