export type SharedKeyringCheck = { unlockEpoch: number | null };

type KeyringLoad = { unlockEpoch?: number | null } | null;
type Check = { startedAt: number; result: Promise<SharedKeyringCheck | null | undefined> };

const checks = new Map<string, Check>();
const listeners = new Map<string, Set<() => void>>();

export function shareKeyringLoads<T extends { load(userId: string): Promise<KeyringLoad> }>(repo: T): T {
  return {
    ...repo,
    load(userId: string) {
      const startedAt = Date.now();
      const load = repo.load(userId);
      const result = load.then(
        (record) => (record ? { unlockEpoch: record.unlockEpoch ?? null } : null),
        () => undefined,
      );
      checks.set(userId, { startedAt, result });
      return load;
    },
  };
}

export function recentKeyringLoad(userId: string, since: number): Promise<SharedKeyringCheck | null | undefined> | null {
  const check = checks.get(userId);
  return check && check.startedAt >= since ? check.result : null;
}

export function notifyKeyringChange(userId: string) {
  for (const listener of [...(listeners.get(userId) ?? [])]) listener();
}

export function subscribeKeyringChange(userId: string, listener: () => void): () => void {
  const set = listeners.get(userId) ?? new Set<() => void>();
  listeners.set(userId, set);
  set.add(listener);
  return () => {
    set.delete(listener);
  };
}
