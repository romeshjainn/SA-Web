"use client";

import { useLayoutEffect, useRef, useState, type ComponentPropsWithRef, type RefObject } from "react";
import { cx } from "@/design-system/utils/cx";
import { Portal } from "./portal";
import { computePosition, type Align, type Side } from "./position";

export interface PopoverProps extends Omit<ComponentPropsWithRef<"div">, "style"> {
  anchorRef: RefObject<HTMLElement | null>;
  open: boolean;
  side?: Side;
  align?: Align;
  offset?: number;
}

/**
 * Floating layer anchored to an element (used by DropdownMenu and Tooltip). Portals into the
 * nearest modal dialog or <body>, positions with `computePosition`, and follows scroll/resize.
 * Not rendered while closed.
 */
export function Popover({
  anchorRef,
  open,
  side = "bottom",
  align = "start",
  offset,
  className,
  ref,
  ...props
}: PopoverProps) {
  const floatingRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState<{ top: number; left: number; maxHeight: number; side: Side } | null>(null);

  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const anchor = anchorRef.current;
      const floating = floatingRef.current;
      if (!anchor || !floating) return;
      const a = anchor.getBoundingClientRect();
      const result = computePosition({
        anchor: { top: a.top, left: a.left, width: a.width, height: a.height },
        floating: { width: floating.offsetWidth, height: floating.scrollHeight },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        side,
        align,
        offset,
      });
      setPos((prev) =>
        prev &&
        prev.top === result.top &&
        prev.left === result.left &&
        prev.maxHeight === result.maxHeight &&
        prev.side === result.side
          ? prev
          : result,
      );
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, { capture: true, passive: true });
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, { capture: true });
      setPos(null);
    };
  }, [open, anchorRef, side, align, offset]);

  if (!open) return null;

  return (
    <Portal>
      <div
        {...props}
        ref={(node) => {
          floatingRef.current = node;
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        data-side={pos?.side ?? side}
        className={cx("fixed z-50", className)}
        style={{
          top: pos?.top ?? 0,
          left: pos?.left ?? 0,
          maxHeight: pos ? pos.maxHeight : undefined,
          visibility: pos ? undefined : "hidden",
        }}
      />
    </Portal>
  );
}
