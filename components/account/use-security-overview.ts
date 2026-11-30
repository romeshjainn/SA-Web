"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { toSessionViews, type SecurityEventRow, type SessionView } from "@/lib/auth/sessions";
import { listSecurityEvents, listSessions, SessionsError } from "@/components/account/sessions-api";

export type SecurityOverview =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ended" }
  | { status: "ready"; sessions: SessionView[]; events: SecurityEventRow[]; eventsFailed: boolean; refreshedAt: number };

export function useSecurityOverview() {
  const [state, setState] = useState<SecurityOverview>({ status: "loading" });
  const [refreshing, setRefreshing] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const client = createClient();
    Promise.all([listSessions(client), listSecurityEvents(client).then((events) => ({ events, failed: false }), (error: unknown) => {
      if (error instanceof SessionsError && error.code === "revoked") throw error;
      return { events: [] as SecurityEventRow[], failed: true };
    })])
      .then(([rows, { events, failed }]) => {
        if (!active) return;
        setState({ status: "ready", sessions: toSessionViews(rows, events), events, eventsFailed: failed, refreshedAt: Date.now() });
      })
      .catch((error: unknown) => {
        if (!active) return;
        setState(error instanceof SessionsError && error.code === "revoked" ? { status: "ended" } : { status: "error" });
      })
      .finally(() => active && setRefreshing(false));
    return () => {
      active = false;
    };
  }, [attempt]);

  const refresh = useCallback(() => {
    setRefreshing(true);
    setAttempt((value) => value + 1);
  }, []);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  return { state, refresh, retry, refreshing };
}
