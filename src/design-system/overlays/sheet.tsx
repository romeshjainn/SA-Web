"use client";

import { cx } from "@/design-system/utils/cx";
import { DESKTOP_QUERY, useMediaQuery } from "./hooks";
import {
  ModalClose,
  ModalDescription,
  ModalFooter,
  ModalRoot,
  ModalSurface,
  ModalTitle,
  ModalTrigger,
  modalReset,
  type ModalRootProps,
  type ModalSurfaceProps,
} from "./modal";

export type SheetSide = "auto" | "bottom" | "right";

export interface SheetContentProps extends ModalSurfaceProps {
  /** "auto" (default): bottom below 768px, right from 768px. */
  side?: SheetSide;
}

const motion = "transition-[translate] duration-[var(--pv-dur-slow)] ease-pv motion-reduce:transition-none";

const sideClass = {
  bottom:
    "top-auto bottom-0 inset-x-0 w-full max-h-[90dvh] rounded-t-lg border-t border-border " +
    "[translate:0_100%] data-[state=open]:[translate:none] starting:data-[state=open]:[translate:0_100%]",
  right:
    "inset-y-0 left-auto right-0 h-dvh w-[min(28rem,100vw)] border-l border-border " +
    "[translate:100%_0] data-[state=open]:[translate:none] starting:data-[state=open]:[translate:100%_0]",
} as const;

function SheetContent({ side = "auto", className, children, ...props }: SheetContentProps) {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const resolved = side === "auto" ? (desktop ? "right" : "bottom") : side;
  return (
    <ModalSurface
      {...props}
      data-side={resolved}
      className={cx(modalReset, "overflow-y-auto overscroll-contain shadow-2", sideClass[resolved], motion, className)}
    >
      {resolved === "bottom" ? (
        <div aria-hidden="true" className="sticky top-0 z-10 flex justify-center bg-raised pb-1 pt-2">
          <span className="h-1 w-10 rounded-pill bg-border-strong" />
        </div>
      ) : null}
      <div
        className={cx(
          "relative px-5 sm:px-6",
          resolved === "bottom"
            ? "pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            : "pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]",
        )}
      >
        {children}
      </div>
    </ModalSurface>
  );
}

function SheetFooter({ className, ...props }: Parameters<typeof ModalFooter>[0]) {
  return <ModalFooter className={cx("sticky bottom-0 -mx-5 bg-raised px-5 py-3 sm:-mx-6 sm:px-6", className)} {...props} />;
}

/**
 * Sheet on native <dialog>: bottom sheet on mobile, right side panel on desktop.
 * Sheet · Sheet.Trigger · Sheet.Content · Sheet.Title · Sheet.Description · Sheet.Footer · Sheet.Close
 */
export function Sheet(props: ModalRootProps) {
  return <ModalRoot {...props} />;
}

Sheet.Trigger = ModalTrigger;
Sheet.Content = SheetContent;
Sheet.Title = ModalTitle;
Sheet.Description = ModalDescription;
Sheet.Footer = SheetFooter;
Sheet.Close = ModalClose;
