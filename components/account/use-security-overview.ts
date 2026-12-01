"use client";

import { useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { toSessionViews, type SecurityEventRow, type SessionView } from "@/lib/auth/sessions";
import type { MySession } from "@/lib/supabase/database.types";
import { QUERY_KEYS, STALE_MS } from "@/lib/query/keys";
import { useQuery, useQueryCache } from "@/lib/query/use-query";
import { listSecurityEvents, listSessions, SessionsError } from "@/components/account/sessions-api";

export type SecurityOverviewData = { rows: MySession[]; events: SecurityEventRow[]; eventsFailed: boolean };

export type SecurityOverview =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ended" }
  | { status: "ready"; sessions: SessionView[]; events: SecurityEventRow[]; eventsFailed: boolean; refreshedAt: number };

const isRevoked = (error: unknown) => error instanceof SessionsError && error.code === "revoked";

export function useSecurityOverview() {
  const cache = useQueryCache();

  const load = useCallback(async (): Promise<SecurityOverviewData> => {
    const client = createClient();
    const [rows, events] = await Promise.all([
      listSessions(client),
      listSecurityEvents(client).catch((error: unknown) => {
        if (isRevoked(error)) throw error;
        return null;
      }),
    ]);
    if (events) return { rows, events, eventsFailed: false };
    const held = cache.getSnapshot<SecurityOverviewData>(QUERY_KEYS.securityOverview).data;
    return { rows, events: held?.events ?? [], eventsFailed: !held || held.eventsFailed };
  }, [cache]);

  const { data, updatedAt, error, fetching, refresh } = useQuery({
    key: QUERY_KEYS.securityOverview,
    load,
    staleMs: STALE_MS.securityOverview,
  });

  const state = useMemo<SecurityOverview>(() => {
    if (isRevoked(error)) return { status: "ended" };
    if (data) {
      return {
        status: "ready",
        sessions: toSessionViews(data.rows, data.events),
        events: data.events,
        eventsFailed: data.eventsFailed,
        refreshedAt: updatedAt,
      };
    }
    return { status: error && !fetching ? "error" : "loading" };
  }, [data, updatedAt, error, fetching]);

  const request = useCallback(() => void refresh(), [refresh]);

  return { state, refresh: request, retry: request, refreshing: fetching && data !== undefined };
}
