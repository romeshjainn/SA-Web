"use client";

import { createContext, useContext } from "react";

export const RecoveryKeyHoldContext = createContext<(recoveryKey: string | null) => void>(() => undefined);

export function useHoldRecoveryKey() {
  return useContext(RecoveryKeyHoldContext);
}
