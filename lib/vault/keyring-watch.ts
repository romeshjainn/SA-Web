export const KEYRING_CHECK_INTERVAL_MS = 60_000;

export type KeyringWatchOptions = {
  check: () => void;
  intervalMs?: number;
  subscribeRemote?: (onChange: () => void) => () => void;
  target?: Pick<EventTarget, "addEventListener" | "removeEventListener">;
  doc?: Pick<Document, "visibilityState" | "addEventListener" | "removeEventListener">;
};

export function watchKeyring(options: KeyringWatchOptions): () => void {
  const target = options.target ?? window;
  const doc = options.doc ?? document;
  const intervalMs = options.intervalMs ?? KEYRING_CHECK_INTERVAL_MS;
  let done = false;

  const run = () => {
    if (done) return;
    try {
      options.check();
    } catch {}
  };
  const whenVisible = () => {
    if (doc.visibilityState !== "hidden") run();
  };

  target.addEventListener("focus", whenVisible);
  target.addEventListener("online", run);
  doc.addEventListener("visibilitychange", whenVisible);
  const timer = intervalMs > 0 ? setInterval(whenVisible, intervalMs) : undefined;
  let unsubscribe: (() => void) | undefined;
  try {
    unsubscribe = options.subscribeRemote?.(run);
  } catch {}
  run();

  return () => {
    if (done) return;
    done = true;
    clearInterval(timer);
    target.removeEventListener("focus", whenVisible);
    target.removeEventListener("online", run);
    doc.removeEventListener("visibilitychange", whenVisible);
    try {
      unsubscribe?.();
    } catch {}
  };
}
