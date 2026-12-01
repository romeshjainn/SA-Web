"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { nowIso } from "@/lib/format";
import { isStandalone } from "@/lib/pwa/install";
import { isAlreadySaved, noteFromShare, readLaunchShare, readShareHash, type SharedLink } from "@/lib/share-inbox/import";
import { listShareInbox, removeFromShareInbox } from "@/lib/share-inbox/native";
import { isNativeAndroid } from "@/lib/sms/native";
import type { NoteItem } from "@/lib/types";
import { useVault, useVaultSync } from "@/lib/vault-store";

type PendingShare = SharedLink & { id: string; at: string };

let launchShare: PendingShare | null | undefined;

function takeLaunchShare() {
  if (launchShare === undefined) {
    const shared = isStandalone() ? readLaunchShare() : null;
    launchShare = shared && { ...shared, id: crypto.randomUUID(), at: nowIso() };
  }
  return launchShare;
}

async function takeShares(): Promise<{ shares: PendingShare[]; done: (ids: string[]) => Promise<void> }> {
  if (isNativeAndroid()) {
    const items = await listShareInbox();
    return {
      shares: items.map(({ at, ...item }) => ({ ...item, at: new Date(at).toISOString() })),
      done: removeFromShareInbox,
    };
  }
  const shared = takeLaunchShare();
  return {
    shares: shared ? [shared] : [],
    done: async () => {
      launchShare = null;
      if (readShareHash(window.location.hash)) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    },
  };
}

export function ShareInboxSync() {
  const { notes, actions } = useVault();
  const { phase } = useVaultSync();
  const latest = useRef({ notes, actions });

  useEffect(() => {
    latest.current = { notes, actions };
  });

  useEffect(() => {
    if (phase !== "ready") return;
    let active = true;
    let busy = false;

    const importShares = async () => {
      if (busy) return;
      busy = true;
      try {
        const { shares, done } = await takeShares();
        if (!active || shares.length === 0) return;
        const { actions: vault } = latest.current;
        const handled: string[] = [];
        const added: { shareId: string; note: NoteItem }[] = [];
        let known = latest.current.notes;
        for (const share of shares) {
          const note = noteFromShare(share, { id: `nt-${share.id}`, at: share.at });
          if (!note || isAlreadySaved(note, known)) {
            handled.push(share.id);
            continue;
          }
          vault.save("notes", note);
          known = [note, ...known];
          added.push({ shareId: share.id, note });
        }
        const stored = new Set((await vault.flush())?.notes.map(({ id }) => id));
        const saved = added.filter(({ note }) => stored.has(note.id));
        const ids = [...handled, ...saved.map(({ shareId }) => shareId)];
        if (ids.length > 0) await done(ids);
        if (!active) return;
        if (saved.length > 0) {
          toast.success(saved.length === 1 ? `“${saved[0].note.title}” saved` : `${saved.length} shared links saved`, {
            action: { label: "Undo", onClick: () => saved.forEach(({ note }) => vault.remove("notes", note.id)) },
          });
        } else if (handled.length > 0) {
          toast("That link is already in your vault");
        }
      } catch {
        return;
      } finally {
        busy = false;
      }
    };

    const onVisible = () => {
      if (document.visibilityState === "visible") void importShares();
    };
    void importShares();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [phase]);

  return null;
}
