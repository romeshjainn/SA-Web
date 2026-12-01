"use client";

import { useState } from "react";
import { useVault } from "@/lib/vault-store";

export function useShowAmounts() {
  const masked = useVault().preferences.maskByDefault;
  const [show, setShow] = useState(!masked);
  const [prevMasked, setPrevMasked] = useState(masked);

  if (masked !== prevMasked) {
    setPrevMasked(masked);
    setShow(!masked);
  }

  return [show, () => setShow((value) => !value)] as const;
}
