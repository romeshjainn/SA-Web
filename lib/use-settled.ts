"use client";

import { useEffect, useState } from "react";

export function useSettled<T>(value: T, delayMs = 600) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}
