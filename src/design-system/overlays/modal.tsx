"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { getTabbable } from "@/design-system/a11y/tabbable";
import { XIcon } from "@/design-system/icons";
import { Button, IconButton, type ButtonVariant } from "@/design-system/primitives";
import { cx } from "@/design-system/utils/cx";
import { isRegistered, popModal, pushModal, returnTargets } from "./modal-stack";
import { PortalContainerContext } from "./portal";

/* ───────────── shared state (Dialog, Sheet, CommandPalette) ───────────── */

interface ModalContextValue {
  open: boolean;
  setOpen: (open: boolean) => void;
  titleId: string;
  descriptionId: string;
  hasDescription: boolean;
  setHasDescription: (has: boolean) => void;
}

const ModalContext = createContext<ModalContextValue | null>(null);

export function useModalContext(part: string): ModalContextValue {
  const ctx = use(ModalContext);
  if (!ctx) throw new Error(`<${part}> must be used inside its <Dialog>/<Sheet> root.`);
  return ctx;
}

export interface ModalRootProps {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial state. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

export function ModalRoot({ open, defaultOpen = false, onOpenChange, children }: ModalRootProps) {
  const [internal, setInternal] = useState(defaultOpen);
  const controlled = open !== undefined;
  const value = controlled ? open : internal;
  const [hasDescription, setHasDescription] = useState(false);
  const titleId = useId();
  const descriptionId = useId();

  const setOpen = useCallback(
    (next: boolean) => {
      if (next === value) return;
      if (!controlled) setInternal(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange, value],
  );

  const ctx = useMemo<ModalContextValue>(
    () => ({ open: value, setOpen, titleId, descriptionId, hasDescription, setHasDescription }),
    [value, setOpen, titleId, descriptionId, hasDescription],
  );
  return <ModalContext value={ctx}>{children}</ModalContext>;
}

/* ───────────── native <dialog> surface ───────────── */

function transitionMs(el: Element): number {
  const style = getComputedStyle(el);
  const parse = (v: string) =>
    v
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (s.endsWith("ms") ? parseFloat(s) : parseFloat(s) * 1000))
      .filter((n) => Number.isFinite(n));
  const durations = parse(style.transitionDuration ?? "");
  const delays = parse(style.transitionDelay ?? "");
  return Math.max(0, ...durations) + Math.max(0, ...delays);
}

function focusInitial(dialog: HTMLDialogElement, preferred: HTMLElement | null | undefined) {
  if (preferred) {
    preferred.focus();
    return;
  }
  const auto = dialog.querySelector<HTMLElement>("[autofocus]");
  const candidates = getTabbable(dialog).filter((el) => !el.hasAttribute("data-pv-no-autofocus"));
  (auto ?? candidates[0] ?? dialog).focus();
}

export interface ModalSurfaceProps extends Omit<ComponentPropsWithRef<"dialog">, "open" | "children"> {
  children: ReactNode;
  /** Element to focus when opened; defaults to the first focusable element. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Close on backdrop click (default true). Esc always closes. */
  dismissOnBackdrop?: boolean;
  /** Override the accessible name when there is no visible <Title>. */
  "aria-label"?: string;
}

/**
 * The single modal implementation: showModal() for focus containment and inert background,
 * Esc/backdrop to close, focus return, scroll lock, enter/exit transitions (data-state).
 */
export function ModalSurface({
  children,
  className,
  initialFocusRef,
  dismissOnBackdrop = true,
  onKeyDown,
  ...rest
}: ModalSurfaceProps) {
  const ctx = useModalContext("Dialog.Content");
  const { open, setOpen } = ctx;
  const [present, setPresent] = useState(open);
  if (open && !present) setPresent(true);
  // State (not just a ref) so the portal container context updates once the element exists.
  const [container, setContainer] = useState<HTMLDialogElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const setDialogNode = useCallback((node: HTMLDialogElement | null) => {
    dialogRef.current = node;
    setContainer(node);
  }, []);
  const downOnBackdrop = useRef(false);

  const finish = useEffectEvent((el: HTMLDialogElement) => {
    const wasFocusedInside = el.contains(document.activeElement) || document.activeElement === document.body;
    if (el.open) el.close();
    popModal(el);
    const target = returnTargets.get(el) ?? null;
    returnTargets.delete(el);
    setPresent(false);
    if (wasFocusedInside && target?.isConnected) target.focus();
  });

  const getInitialFocus = useEffectEvent(() => initialFocusRef?.current);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        let target = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        // Opened from inside a dialog that is closing: inherit its return target.
        const host = target?.closest("dialog");
        if (host && host !== dialog && !isRegistered(host)) target = returnTargets.get(host) ?? target;
        returnTargets.set(dialog, target);
        dialog.showModal();
        pushModal(dialog);
        dialog.dataset.state = "open";
        focusInitial(dialog, getInitialFocus());
      } else {
        dialog.dataset.state = "open";
        pushModal(dialog);
      }
      return;
    }
    if (!present) return;
    dialog.dataset.state = "closed";
    // Leave the stack immediately so a follow-up dialog (e.g. from a palette action) is not "stacked".
    popModal(dialog);
    const ms = transitionMs(dialog);
    if (ms === 0) {
      // Synchronising React with the native <dialog>: unmount immediately when there is no exit transition.
      finish(dialog);
      return;
    }
    const timer = window.setTimeout(() => finish(dialog), ms);
    return () => window.clearTimeout(timer);
  }, [open, present, container]);

  // Unmount while open: release scroll lock and stack entry.
  useEffect(() => {
    const dialog = container;
    if (!dialog) return;
    return () => {
      if (dialog.open) dialog.close();
      popModal(dialog);
    };
  }, [container]);

  if (!present) return null;

  return (
    <dialog
      {...rest}
      ref={setDialogNode}
      tabIndex={-1}
      aria-labelledby={rest["aria-label"] ? undefined : ctx.titleId}
      aria-describedby={ctx.hasDescription ? ctx.descriptionId : undefined}
      className={className}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          setOpen(false);
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        setOpen(false);
      }}
      onClose={() => {
        // Browser forced a close (e.g. repeated Esc): sync the controlled state.
        if (open) setOpen(false);
      }}
      onPointerDown={(e) => {
        downOnBackdrop.current = e.target === e.currentTarget;
      }}
      onClick={(e) => {
        if (dismissOnBackdrop && downOnBackdrop.current && e.target === e.currentTarget) setOpen(false);
        downOnBackdrop.current = false;
      }}
    >
      <PortalContainerContext value={container}>{children}</PortalContainerContext>
    </dialog>
  );
}

/** Shared enter/exit motion: opacity + 8px rise, 180ms; instant under reduced motion (tokens). */
export const modalMotion =
  "opacity-0 [translate:0_8px] data-[state=open]:opacity-100 data-[state=open]:[translate:none] " +
  "starting:data-[state=open]:opacity-0 starting:data-[state=open]:[translate:0_8px] " +
  "transition-[opacity,translate] duration-[var(--pv-dur-base)] ease-pv motion-reduce:transition-none";

/** Neutralise UA <dialog> styles; layout comes from each variant. */
export const modalReset = "m-0 max-h-none max-w-none border-0 p-0 bg-raised text-text backdrop:bg-overlay";

/* ───────────── shared parts ───────────── */

export function ModalTitle({ className, ...props }: ComponentPropsWithRef<"h2">) {
  const { titleId } = useModalContext("Dialog.Title");
  return (
    <h2 id={titleId} className={cx("font-display text-xl font-medium text-text text-balance break-words", className)} {...props} />
  );
}

export function ModalDescription({ className, ...props }: ComponentPropsWithRef<"p">) {
  const { descriptionId, setHasDescription } = useModalContext("Dialog.Description");
  useLayoutEffect(() => {
    setHasDescription(true);
    return () => setHasDescription(false);
  }, [setHasDescription]);
  return <p id={descriptionId} className={cx("mt-2 text-sm text-muted text-pretty", className)} {...props} />;
}

export function ModalFooter({ className, ...props }: ComponentPropsWithRef<"div">) {
  return (
    <div className={cx("mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)} {...props} />
  );
}

export interface ModalTriggerProps extends ComponentPropsWithRef<"button"> {
  tone?: ButtonVariant;
}

export function ModalTrigger({ tone = "secondary", onClick, ...props }: ModalTriggerProps) {
  const { open, setOpen } = useModalContext("Dialog.Trigger");
  return (
    <Button
      variant={tone}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) setOpen(true);
      }}
      {...props}
    />
  );
}

export interface ModalCloseProps extends ComponentPropsWithRef<"button"> {
  tone?: ButtonVariant;
}

/** With children: a text button. Without children: an icon "×" button labelled "Close". */
export function ModalClose({ className, tone = "secondary", onClick, children, ...props }: ModalCloseProps) {
  const { setOpen } = useModalContext("Dialog.Close");
  const close = (e: MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    if (!e.defaultPrevented) setOpen(false);
  };
  if (children === undefined) {
    const { "aria-label": label = "Close", ...rest } = props;
    return (
      <IconButton
        label={label}
        icon={<XIcon size={20} />}
        data-pv-no-autofocus=""
        className={cx("absolute right-2 top-2", className)}
        onClick={close}
        {...rest}
      />
    );
  }
  return (
    <Button variant={tone} className={className} onClick={close} {...props}>
      {children}
    </Button>
  );
}
