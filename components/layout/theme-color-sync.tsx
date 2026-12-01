"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";

const themeColors = { light: "#f7f9fc", dark: "#0b0d12" };

export function ThemeColorSync() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    if (resolvedTheme !== "light" && resolvedTheme !== "dark") return;
    const apply = () => {
      for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
        meta.setAttribute("content", themeColors[resolvedTheme]);
      }
    };
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.head, { childList: true });
    return () => observer.disconnect();
  }, [resolvedTheme]);

  return null;
}
