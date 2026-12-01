import { LOGIN_PATHS, sessionEndedPath } from "@/lib/auth/messages";

export type SessionEndReason = "ended" | "password-changed" | "signed-out-everywhere";

const CHANNEL = "vault-auth";
const EVENT = "vault:session-ended";
const REASONS = new Set<SessionEndReason>(["ended", "password-changed", "signed-out-everywhere"]);

let signingOut = false;

export function markSigningOut(value = true) {
  signingOut = value;
}

export function isSigningOut() {
  return signingOut;
}

function channel(): BroadcastChannel | null {
  try {
    return typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel(CHANNEL);
  } catch {
    return null;
  }
}

export function notifySessionEnded(reason: SessionEndReason = "ended", { broadcast = true }: { broadcast?: boolean } = {}) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<SessionEndReason>(EVENT, { detail: reason }));
  if (!broadcast) return;
  const bc = channel();
  bc?.postMessage({ type: "session-ended", reason });
  bc?.close();
}

export function subscribeSessionEnded(listener: (reason: SessionEndReason, remote: boolean) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onLocal = (event: Event) => {
    const reason = (event as CustomEvent<unknown>).detail;
    listener(REASONS.has(reason as SessionEndReason) ? (reason as SessionEndReason) : "ended", false);
  };
  window.addEventListener(EVENT, onLocal);
  const bc = channel();
  if (bc) {
    bc.onmessage = (event: MessageEvent<unknown>) => {
      const data = event.data as { type?: unknown; reason?: unknown } | null;
      if (data?.type !== "session-ended") return;
      listener(REASONS.has(data.reason as SessionEndReason) ? (data.reason as SessionEndReason) : "ended", true);
    };
  }
  return () => {
    window.removeEventListener(EVENT, onLocal);
    bc?.close();
  };
}

export function loginPathForReason(reason: SessionEndReason, next?: string): string {
  if (reason === "password-changed") return LOGIN_PATHS.passwordChanged;
  if (reason === "signed-out-everywhere") return LOGIN_PATHS.signedOutEverywhere;
  return sessionEndedPath(next);
}
