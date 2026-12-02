export type OfflineCopy = { appSaved: boolean; filesSaved: boolean; filesFailed: boolean };

const EMPTY: OfflineCopy = { appSaved: false, filesSaved: false, filesFailed: false };
let current = EMPTY;
const listeners = new Set<() => void>();

export function setOfflineCopy(patch: Partial<OfflineCopy>): void {
  current = { ...current, ...patch };
  for (const listener of listeners) listener();
}

export function resetOfflineCopy(): void {
  setOfflineCopy(EMPTY);
}

export function getOfflineCopy(): OfflineCopy {
  return current;
}

export function getServerOfflineCopy(): OfflineCopy {
  return EMPTY;
}

export function subscribeOfflineCopy(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
