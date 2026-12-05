"use client";

import { useEffect, useRef } from "react";

/** Moves focus to the step heading whenever the step changes (not on first render). */
export function useStepFocus(step: unknown) {
  const ref = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.focus();
  }, [step]);
  return ref;
}
