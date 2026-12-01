import { useSyncExternalStore } from "react";
import { getUpdateSnapshot, subscribeUpdates, type UpdateSnapshot } from "@/lib/ota/updater";

const onServer = () => null;

export function useUpdates(): UpdateSnapshot | null {
  return useSyncExternalStore<UpdateSnapshot | null>(subscribeUpdates, getUpdateSnapshot, onServer);
}
