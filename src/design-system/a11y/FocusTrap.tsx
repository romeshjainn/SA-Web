"use client";

import { useEffect, useRef, type ComponentPropsWithoutRef, type RefObject } from "react";
import { getTabbable } from "./tabbable";

export interface FocusTrapOptions {
  /** Trap only while true. Default true. */
  active?: boolean;
  /** Move focus into the container on activation. Default true. */
  autoFocus?: boolean;
  /** Return focus to the previously focused element on deactivation. Default true. */
  restoreFocus?: boolean;
}

/**
 * Keeps Tab / Shift+Tab cycling inside `ref` while active. For non-dialog contexts (inline
 * editors, popovers, the lock screen); modal dialogs use native <dialog>.showModal() instead.
 */
export function useFocusTrap<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { active = true, autoFocus = true, restoreFocus = true }: FocusTrapOptions = {},
): void {
  useEffect(() => {
    const container = ref.current;
    if (!active || !container) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    if (autoFocus && !container.contains(document.activeElement)) {
      const first = getTabbable(container)[0];
      if (first) first.focus();
      else {
        if (!container.hasAttribute("tabindex")) container.tabIndex = -1;
        container.focus();
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab" || !container) return;
      const items = getTabbable(container);
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) {
        event.preventDefault();
        return;
      }
      const current = document.activeElement;
      if (event.shiftKey && (current === first || !container.contains(current))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (current === last || !container.contains(current))) {
        event.preventDefault();
        first.focus();
      }
    }

    function onFocusIn(event: FocusEvent) {
      if (container && event.target instanceof Node && !container.contains(event.target)) {
        (getTabbable(container)[0] ?? container).focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("focusin", onFocusIn);
      if (restoreFocus && previous?.isConnected) previous.focus();
    };
  }, [ref, active, autoFocus, restoreFocus]);
}

export type FocusTrapProps = FocusTrapOptions & ComponentPropsWithoutRef<"div">;

/** Container component form of `useFocusTrap`. */
export function FocusTrap({ active, autoFocus, restoreFocus, children, ...rest }: FocusTrapProps) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, { active, autoFocus, restoreFocus });
  return (
    <div ref={ref} {...rest}>
      {children}
    </div>
  );
}
