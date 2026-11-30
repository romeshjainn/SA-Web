"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useVault } from "@/lib/vault-store";
import { fetchOwnerShares, revokeShareLink, ShareRequestError } from "@/lib/sharing/client";
import { mergeShares, pendingRevokes, terminalUpdates, type ServerSnapshot, type ShareView } from "@/components/shared/share-sync";

const TICK_MS = 30_000;
const REFRESH_MS = 60_000;
const REVOKE_RETRY_MS = 60_000;

function subscribeClock(onChange: () => void) {
  const timer = setInterval(onChange, TICK_MS);
  return () => clearInterval(timer);
}

const clockSnapshot = () => Math.floor(Date.now() / TICK_MS) * TICK_MS;

export function useNow() {
  return useSyncExternalStore(subscribeClock, clockSnapshot, clockSnapshot);
}

export type ServerState = "loading" | "ready" | "error";

export function useOwnerShares() {
  const [snapshot, setSnapshot] = useState<ServerSnapshot | null>(null);
  const [state, setState] = useState<ServerState>("loading");
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);

  const refresh = useCallback(async () => {
    const id = ++request.current;
    try {
      const shares = await fetchOwnerShares();
      if (id !== request.current) return;
      setSnapshot({ shares, fetchedAt: Date.now() });
      setState("ready");
      setError(null);
    } catch (cause) {
      if (id !== request.current) return;
      setState("error");
      setError(cause instanceof ShareRequestError ? cause.message : "Couldn't check link status.");
    }
  }, []);

  useEffect(() => {
    const requests = request;
    const load = () => void refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, REFRESH_MS);
    queueMicrotask(load);
    window.addEventListener("online", load);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      requests.current++;
      clearInterval(timer);
      window.removeEventListener("online", load);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return { snapshot, state, error, refresh };
}

export function useShareViews() {
  const { shares, actions } = useVault();
  const { snapshot, state, error, refresh } = useOwnerShares();
  const now = useNow();
  const views = useMemo(() => mergeShares(shares, snapshot, now), [shares, snapshot, now]);
  const attempts = useRef(new Map<string, number>());
  const inflight = useRef(new Set<string>());
  const warned = useRef(new Set<string>());

  useEffect(() => {
    for (const update of terminalUpdates(shares, views)) actions.save("shares", update);
  }, [shares, views, actions]);

  const pending = pendingRevokes(views).join(",");

  useEffect(() => {
    if (!pending) return;
    for (const id of pending.split(",")) {
      const last = attempts.current.get(id) ?? 0;
      if (inflight.current.has(id) || Date.now() - last < REVOKE_RETRY_MS) continue;
      inflight.current.add(id);
      attempts.current.set(id, Date.now());
      revokeShareLink(id)
        .catch((cause: unknown) => {
          if (cause instanceof ShareRequestError && cause.code === "not_found") return;
          if (!warned.current.has(id)) {
            warned.current.add(id);
            toast.error("A revoked link is still active", {
              description: "Vault couldn't reach the server to revoke it. It will keep retrying.",
            });
          }
        })
        .finally(() => {
          inflight.current.delete(id);
          void refresh();
        });
    }
  }, [pending, refresh, snapshot]);

  const revoke = useCallback(
    async (view: ShareView) => {
      attempts.current.set(view.share.id, Date.now());
      try {
        await actions.revokeShare(view.share.id);
      } catch (cause) {
        if (!(cause instanceof ShareRequestError && cause.code === "not_found")) throw cause;
      }
      await refresh();
    },
    [actions, refresh]
  );

  return { views, now, serverState: state, serverError: error, refresh, revoke };
}
