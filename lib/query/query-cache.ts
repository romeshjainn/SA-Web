export type PersistedQuery = { data: unknown; updatedAt: number; stale: boolean };

export type QueryPersister = {
  read(key: string): Promise<PersistedQuery | null>;
  write(key: string, entry: PersistedQuery): Promise<void>;
  remove(prefix: string): Promise<void>;
};

export type QuerySnapshot<T = unknown> = {
  data: T | undefined;
  updatedAt: number;
  error: unknown;
  fetching: boolean;
  stale: boolean;
  epoch: number;
};

export type FetchOptions = { staleMs: number; force?: boolean };

export type QueryCache = {
  getSnapshot<T>(key: string): QuerySnapshot<T>;
  subscribe(key: string, listener: () => void): () => void;
  fetch<T>(key: string, load: () => Promise<T>, options: FetchOptions): Promise<T>;
  setData<T>(key: string, update: (current: T) => T): void;
  invalidate(prefix: string): void;
  clear(): Promise<void>;
  dispose(): void;
};

type Inflight = { version: number; promise: Promise<unknown> };

type Entry = {
  snapshot: QuerySnapshot;
  version: number;
  inflight: Inflight | null;
  hydrating: Promise<void> | null;
  listeners: Set<() => void>;
};

const EMPTY: QuerySnapshot = { data: undefined, updatedAt: 0, error: null, fetching: false, stale: true, epoch: 0 };

const live = new Set<QueryCache>();

export function invalidateQueries(prefix: string) {
  for (const cache of live) cache.invalidate(prefix);
}

export function createQueryCache(options: { persister?: QueryPersister | null; now?: () => number } = {}): QueryCache {
  const persister = options.persister ?? null;
  const now = options.now ?? Date.now;
  const entries = new Map<string, Entry>();
  let disposed = false;
  let writes: Promise<unknown> = Promise.resolve();

  function entryFor(key: string): Entry {
    let entry = entries.get(key);
    if (!entry) {
      entry = { snapshot: EMPTY, version: 0, inflight: null, hydrating: null, listeners: new Set() };
      entries.set(key, entry);
    }
    return entry;
  }

  function patch(entry: Entry, change: Partial<QuerySnapshot>) {
    entry.snapshot = { ...entry.snapshot, ...change };
    for (const listener of [...entry.listeners]) listener();
  }

  function persist(key: string, entry: Entry) {
    if (!persister || disposed) return;
    const version = entry.version;
    const { data, updatedAt, stale } = entry.snapshot;
    writes = writes
      .then(() => (disposed || entry.version !== version ? undefined : persister.write(key, { data, updatedAt, stale })))
      .catch(() => undefined);
  }

  function hydrate(key: string, entry: Entry): Promise<void> {
    if (!persister) return Promise.resolve();
    const version = entry.version;
    entry.hydrating ??= writes
      .then(() => persister.read(key))
      .then((saved) => {
        if (!saved || disposed || entry.version !== version || entry.snapshot.data !== undefined) return;
        patch(entry, { data: saved.data, updatedAt: saved.updatedAt, stale: saved.stale });
      })
      .catch(() => undefined);
    return entry.hydrating;
  }

  const cache: QueryCache = {
    getSnapshot<T>(key: string) {
      return (entries.get(key)?.snapshot ?? EMPTY) as QuerySnapshot<T>;
    },

    subscribe(key, listener) {
      const entry = entryFor(key);
      entry.listeners.add(listener);
      return () => {
        entry.listeners.delete(listener);
      };
    },

    async fetch<T>(key: string, load: () => Promise<T>, { staleMs, force = false }: FetchOptions): Promise<T> {
      const entry = entryFor(key);
      await hydrate(key, entry);
      if (disposed) throw new Error("Query cache is closed");
      const current = entry.snapshot;
      const age = now() - current.updatedAt;
      if (!force && current.data !== undefined && !current.stale && age >= 0 && age < staleMs) return current.data as T;
      if (entry.inflight && entry.inflight.version === entry.version) return entry.inflight.promise as Promise<T>;

      const version = entry.version;
      const promise = load().then(
        (data) => {
          if (entry.inflight?.promise === promise) entry.inflight = null;
          if (!disposed && entry.version === version) {
            patch(entry, { data, updatedAt: now(), error: null, fetching: false, stale: false });
            persist(key, entry);
          }
          return data;
        },
        (error: unknown) => {
          if (entry.inflight?.promise === promise) entry.inflight = null;
          if (!disposed && entry.version === version) patch(entry, { error, fetching: false });
          throw error;
        },
      );
      entry.inflight = { version, promise };
      patch(entry, { fetching: true });
      return promise;
    },

    setData<T>(key: string, update: (current: T) => T) {
      const entry = entryFor(key);
      if (disposed || entry.snapshot.data === undefined) return;
      const data = update(entry.snapshot.data as T);
      const superseded = entry.inflight !== null;
      entry.version++;
      patch(entry, { data, fetching: false, ...(superseded ? { stale: true, epoch: entry.snapshot.epoch + 1 } : {}) });
      persist(key, entry);
    },

    invalidate(prefix) {
      if (disposed) return;
      if (persister) writes = writes.then(() => persister.remove(prefix)).catch(() => undefined);
      for (const [key, entry] of entries) {
        if (key !== prefix && !key.startsWith(`${prefix}/`)) continue;
        entry.version++;
        patch(entry, { stale: true, fetching: false, epoch: entry.snapshot.epoch + 1 });
        if (entry.snapshot.data !== undefined) persist(key, entry);
      }
    },

    async clear() {
      for (const entry of entries.values()) {
        entry.version++;
        entry.inflight = null;
        patch(entry, { ...EMPTY, epoch: entry.snapshot.epoch + 1 });
      }
      if (!persister || disposed) return;
      writes = writes.then(() => persister.remove("")).catch(() => undefined);
      await writes;
    },

    dispose() {
      disposed = true;
      live.delete(cache);
      for (const entry of entries.values()) {
        entry.version++;
        entry.inflight = null;
        patch(entry, EMPTY);
        entry.listeners.clear();
      }
      entries.clear();
    },
  };

  live.add(cache);
  return cache;
}
