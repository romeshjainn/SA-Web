import type { ProgressHandler } from "./types";

type Waiter = { onProgress?: ProgressHandler };

type Shared<T> = { controller: AbortController; waiters: Set<Waiter>; promise: Promise<T> };

const downloads = new WeakMap<object, Map<string, Shared<unknown>>>();

function abortError(signal: AbortSignal): unknown {
  return signal.reason ?? new DOMException("Aborted", "AbortError");
}

export function shareDownload<T>(
  scope: object,
  key: string,
  options: { signal?: AbortSignal; onProgress?: ProgressHandler },
  start: (shared: { signal: AbortSignal; onProgress: ProgressHandler }) => Promise<T>,
): Promise<T> {
  const { signal, onProgress } = options;
  if (signal?.aborted) return Promise.reject(abortError(signal));
  const active = downloads.get(scope) ?? new Map<string, Shared<unknown>>();
  downloads.set(scope, active);

  let entry = active.get(key) as Shared<T> | undefined;
  if (!entry) {
    const controller = new AbortController();
    const waiters = new Set<Waiter>();
    const created: Shared<T> = {
      controller,
      waiters,
      promise: start({
        signal: controller.signal,
        onProgress: (progress) => {
          for (const waiter of waiters) waiter.onProgress?.(progress);
        },
      }),
    };
    const release = () => {
      if (active.get(key) === created) active.delete(key);
    };
    created.promise.then(release, release);
    active.set(key, created);
    entry = created;
  }

  const shared = entry;
  const waiter: Waiter = { onProgress };
  shared.waiters.add(waiter);
  const leave = () => {
    shared.waiters.delete(waiter);
    if (shared.waiters.size > 0) return;
    if (active.get(key) === shared) active.delete(key);
    shared.controller.abort();
  };

  return new Promise<T>((resolve, reject) => {
    const onAbort = () => {
      leave();
      reject(abortError(signal as AbortSignal));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    const settle = () => {
      signal?.removeEventListener("abort", onAbort);
      shared.waiters.delete(waiter);
    };
    shared.promise.then(
      (value) => {
        settle();
        resolve(value);
      },
      (error: unknown) => {
        settle();
        reject(error);
      },
    );
  });
}
