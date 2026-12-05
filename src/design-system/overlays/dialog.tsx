"use client";

import { cx } from "@/design-system/utils/cx";
import {
  ModalClose,
  ModalDescription,
  ModalFooter,
  ModalRoot,
  ModalSurface,
  ModalTitle,
  ModalTrigger,
  modalMotion,
  modalReset,
  type ModalRootProps,
  type ModalSurfaceProps,
} from "./modal";

const sizes = {
  sm: "w-[min(24rem,calc(100vw-2rem))]",
  md: "w-[min(32rem,calc(100vw-2rem))]",
  lg: "w-[min(44rem,calc(100vw-2rem))]",
} as const;

export interface DialogContentProps extends ModalSurfaceProps {
  size?: keyof typeof sizes;
}

function DialogContent({ className, size = "md", children, ...props }: DialogContentProps) {
  return (
    <ModalSurface
      {...props}
      className={cx(
        modalReset,
        // UA centring (fixed + inset 0 + margin auto) is restored with m-auto.
        "m-auto max-h-[85dvh] overflow-y-auto overscroll-contain rounded-lg border border-border shadow-2",
        sizes[size],
        modalMotion,
        className,
      )}
    >
      <div className="relative p-5 sm:p-6">{children}</div>
    </ModalSurface>
  );
}

/**
 * Centred modal dialog on native <dialog>. Compound API:
 * Dialog (root) · Dialog.Trigger · Dialog.Content · Dialog.Title · Dialog.Description · Dialog.Footer · Dialog.Close
 */
export function Dialog(props: ModalRootProps) {
  return <ModalRoot {...props} />;
}

Dialog.Trigger = ModalTrigger;
Dialog.Content = DialogContent;
Dialog.Title = ModalTitle;
Dialog.Description = ModalDescription;
Dialog.Footer = ModalFooter;
Dialog.Close = ModalClose;
