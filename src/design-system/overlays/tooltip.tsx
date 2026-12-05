"use client";

import {
  cloneElement,
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent,
  type ReactElement,
} from "react";
import { Popover } from "./popover";
import type { Side } from "./position";

type TriggerProps = { "aria-describedby"?: string };

export interface TooltipProps {
  /** Short supplementary text. Never the only place information lives. */
  content: string;
  /** A single focusable element (e.g. an icon button that already has an aria-label). */
  children: ReactElement<TriggerProps>;
  side?: Side;
  /** Hover delay in ms (focus shows immediately). */
  delay?: number;
}

/**
 * Tooltip: shows on mouse hover and keyboard focus, hides on Esc, blur or pointer leave.
 * role="tooltip" + aria-describedby on the trigger. Touch pointers never open it, so taps are
 * never blocked; the tooltip itself can be hovered (WCAG 1.4.13).
 */
export function Tooltip({ content, children, side = "top", delay = 400 }: TooltipProps) {
  const id = useId();
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const [open, setOpen] = useState(false);
  const showTimer = useRef<number | undefined>(undefined);
  const hideTimer = useRef<number | undefined>(undefined);

  const clear = () => {
    window.clearTimeout(showTimer.current);
    window.clearTimeout(hideTimer.current);
  };
  const show = (ms: number) => {
    clear();
    if (ms === 0) setOpen(true);
    else showTimer.current = window.setTimeout(() => setOpen(true), ms);
  };
  const hide = (ms = 0) => {
    clear();
    if (ms === 0) setOpen(false);
    else hideTimer.current = window.setTimeout(() => setOpen(false), ms);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // Dismiss the tooltip only; do not also close an enclosing dialog.
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open]);

  useEffect(() => () => {
    window.clearTimeout(showTimer.current);
    window.clearTimeout(hideTimer.current);
  }, []);

  const describedBy = [children.props["aria-describedby"], id].filter(Boolean).join(" ");
  const trigger = cloneElement(children, { "aria-describedby": describedBy });

  return (
    <>
      {/* Wrapper carries the anchor and listeners so the child's own ref/handlers stay untouched. */}
      <span
        ref={anchorRef}
        className="inline-flex"
        onPointerEnter={(e: PointerEvent<HTMLSpanElement>) => {
          if (e.pointerType !== "touch") show(delay);
        }}
        onPointerLeave={() => hide(100)}
        onFocus={() => show(0)}
        onBlur={() => hide()}
      >
        {trigger}
      </span>
      {/* Always in the DOM (hidden when closed) so aria-describedby resolves. */}
      {open ? null : (
        <span id={id} hidden>
          {content}
        </span>
      )}
      <Popover
        anchorRef={anchorRef}
        open={open}
        side={side}
        align="center"
        id={open ? id : undefined}
        role="tooltip"
        className="pointer-events-auto max-w-64 rounded-sm bg-text px-2 py-1 text-xs text-surface shadow-1"
        onPointerEnter={() => clear()}
        onPointerLeave={() => hide(100)}
      >
        {content}
      </Popover>
    </>
  );
}
