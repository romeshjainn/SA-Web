"use client";

import { useCallback, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

export type AccountInfo = {
  id: string;
  email: string;
  emailVerified: boolean;
  pendingEmail: string | null;
  createdAt: string;
  lastSignInAt: string | null;
};

export type AccountState =
  | { status: "loading" }
  | { status: "ready"; account: AccountInfo }
  | { status: "error" };

export function toAccountInfo(user: User): AccountInfo {
  return {
    id: user.id,
    email: user.email ?? "",
    emailVerified: Boolean(user.email_confirmed_at),
    pendingEmail: user.new_email ?? null,
    createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at ?? null,
  };
}

export function accountReference(userId: string) {
  const hex = userId.replace(/-/g, "").toUpperCase();
  return `VLT-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

export function useAccount() {
  const [state, setState] = useState<AccountState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data, error }) => {
        if (!active) return;
        setState(error || !data.user ? { status: "error" } : { status: "ready", account: toAccountInfo(data.user) });
      })
      .catch(() => active && setState({ status: "error" }));
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active || !session?.user || event === "SIGNED_OUT") return;
      if (event === "USER_UPDATED" || event === "TOKEN_REFRESHED") setState({ status: "ready", account: toAccountInfo(session.user) });
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }, []);

  return { state, retry };
}
