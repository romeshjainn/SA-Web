"use client";

import { useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};

function detectApple(): boolean {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? nav.platform ?? "";
  return /mac|iphone|ipad|ipod/i.test(platform);
}

/** True on Apple platforms (⌘ instead of Ctrl). Server snapshot is `false`, so SSR shows "Ctrl". */
export function useIsApplePlatform(): boolean {
  return useSyncExternalStore(noopSubscribe, detectApple, () => false);
}
