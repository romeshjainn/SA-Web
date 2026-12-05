"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { Button, type ButtonVariant } from "@/design-system/primitives";
import { cx } from "@/design-system/utils/cx";
import { Popover } from "./popover";
import type { Align, Side } from "./position";

type Focus = "first" | "last" | null;

interface MenuContextValue {
  open: boolean;
  /** Open (optionally moving focus to the first/last item) or close (returning focus to the trigger). */
  setOpen: (open: boolean, focus?: Focus) => void;
  initialFocus: Focus;
  triggerRef: RefObject<HTMLButtonElement | null>;
  triggerId: string;
  menuId: string;
}

const MenuContext = createContext<MenuContextValue | null>(null);

function useMenu(part: string) {
  const ctx = use(MenuContext);
  if (!ctx) throw new Error(`<${part}> must be used inside <DropdownMenu>.`);
  return ctx;
}

export interface DropdownMenuProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}

/**
 * Menu button pattern (WAI-ARIA APG). Compound API:
 * DropdownMenu · DropdownMenu.Trigger · DropdownMenu.Content · DropdownMenu.Item · DropdownMenu.Separator
 */
export function DropdownMenu({ open, defaultOpen = false, onOpenChange, children }: DropdownMenuProps) {
  const [internal, setInternal] = useState(defaultOpen);
  const controlled = open !== undefined;
  const value = controlled ? open : internal;
  const [initialFocus, setInitialFocus] = useState<Focus>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const triggerId = useId();
  const menuId = useId();

  const setOpen = useCallback(
    (next: boolean, focus: Focus = null) => {
      setInitialFocus(focus);
      if (!next && value) triggerRef.current?.focus();
      if (next === value) return;
      if (!controlled) setInternal(next);
      onOpenChange?.(next);
    },
    [controlled, onOpenChange, value],
  );

  const ctx = useMemo(
    () => ({ open: value, setOpen, initialFocus, triggerRef, triggerId, menuId }),
    [value, setOpen, initialFocus, triggerId, menuId],
  );
  return <MenuContext value={ctx}>{children}</MenuContext>;
}

export interface DropdownMenuTriggerProps extends Omit<ComponentPropsWithRef<"button">, "ref"> {
  tone?: ButtonVariant;
}

function Trigger({ tone = "ghost", onClick, onKeyDown, ...props }: DropdownMenuTriggerProps) {
  const { open, setOpen, triggerRef, triggerId, menuId } = useMenu("DropdownMenu.Trigger");
  return (
    <Button
      variant={tone}
      id={triggerId}
      ref={triggerRef}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={open ? menuId : undefined}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented) return;
        if (open) setOpen(false);
        else setOpen(true, "first");
      }}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented) return;
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setOpen(true, "first");
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setOpen(true, "last");
        }
      }}
      {...props}
    />
  );
}

function items(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]:not([aria-disabled="true"])'));
}

export interface DropdownMenuContentProps extends Omit<ComponentPropsWithRef<"div">, "ref"> {
  side?: Side;
  align?: Align;
}

function Content({ side = "bottom", align = "start", className, children, ...props }: DropdownMenuContentProps) {
  const { open, setOpen, initialFocus, triggerRef, triggerId, menuId } = useMenu("DropdownMenu.Content");
  const menuRef = useRef<HTMLDivElement | null>(null);
  const typeahead = useRef({ text: "", timer: 0 });

  // Initial focus once mounted and positioned.
  useEffect(() => {
    if (!open) return;
    const list = items(menuRef.current);
    const target = initialFocus === "last" ? list[list.length - 1] : list[0];
    (target ?? menuRef.current)?.focus();
  }, [open, initialFocus]);

  // Close on outside pointer down.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, setOpen, triggerRef]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const list = items(menuRef.current);
    const index = list.indexOf(document.activeElement as HTMLElement);
    const focusAt = (i: number) => list[(i + list.length) % list.length]?.focus();
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        focusAt(index + 1);
        return;
      case "ArrowUp":
        e.preventDefault();
        focusAt(index < 0 ? -1 : index - 1);
        return;
      case "Home":
        e.preventDefault();
        focusAt(0);
        return;
      case "End":
        e.preventDefault();
        focusAt(-1);
        return;
      case "Escape":
        // preventDefault tells an enclosing dialog not to close as well.
        e.preventDefault();
        setOpen(false);
        return;
      case "Tab":
        // Focus moves to the trigger first, so the default Tab continues from there.
        setOpen(false);
        return;
    }
    if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const ta = typeahead.current;
      window.clearTimeout(ta.timer);
      ta.text += e.key.toLowerCase();
      ta.timer = window.setTimeout(() => (ta.text = ""), 500);
      // Repeating one key cycles through matches; a typed prefix keeps the current item if it still matches.
      const repeated = [...ta.text].every((c) => c === ta.text[0]);
      const needle = repeated ? ta.text.slice(0, 1) : ta.text;
      const start = repeated ? index + 1 : Math.max(index, 0);
      const ordered = [...list.slice(start), ...list.slice(0, start)];
      const match = ordered.find((el) => (el.textContent ?? "").trim().toLowerCase().startsWith(needle));
      match?.focus();
    }
  };

  return (
    <Popover
      {...props}
      anchorRef={triggerRef}
      open={open}
      side={side}
      align={align}
      ref={menuRef}
      id={menuId}
      role="menu"
      tabIndex={-1}
      aria-labelledby={triggerId}
      aria-orientation="vertical"
      className={cx("rounded-md border border-border bg-raised text-text shadow-2", "min-w-48 overflow-y-auto p-1 outline-none", className)}
      onKeyDown={onKeyDown}
    >
      {children}
    </Popover>
  );
}

export interface DropdownMenuItemProps extends Omit<ComponentPropsWithRef<"button">, "onSelect"> {
  tone?: "default" | "danger";
  /** Called on activation; the menu then closes and focus returns to the trigger. */
  onSelect?: () => void;
}

function Item({ tone = "default", onSelect, disabled, className, onClick, ...props }: DropdownMenuItemProps) {
  const { setOpen } = useMenu("DropdownMenu.Item");
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      aria-disabled={disabled || undefined}
      className={cx(
        "flex min-h-touch w-full touch-manipulation items-center gap-3 rounded-sm px-3 text-left text-sm",
        "hover:bg-sunken focus:bg-sunken focus-visible:outline-offset-[-2px]",
        "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
        tone === "danger" ? "text-danger" : "text-text",
        className,
      )}
      onClick={(e) => {
        onClick?.(e);
        if (disabled || e.defaultPrevented) return;
        setOpen(false);
        onSelect?.();
      }}
      {...props}
    />
  );
}

function Separator({ className }: { className?: string }) {
  return <div role="separator" className={cx("my-1 h-px bg-border", className)} />;
}

DropdownMenu.Trigger = Trigger;
DropdownMenu.Content = Content;
DropdownMenu.Item = Item;
DropdownMenu.Separator = Separator;
