"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import type { Notifier, ToastInput, ToastTone } from "@/core/notifications/types";
import { XIcon } from "@/design-system/icons";
import { IconButton } from "@/design-system/primitives";
import { cx } from "@/design-system/utils/cx";
import { useIsClient } from "./hooks";
import { getTopModal, subscribeModals } from "./modal-stack";

export const DEFAULT_TOAST_DURATION = 5000;

interface ToastRecord {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  action?: ToastInput["action"];
  duration: number;
}

const ToastContext = createContext<Notifier | null>(null);

/** Access the app-wide Notifier. Must be inside <ToastProvider>. */
export function useToast(): Notifier {
  const ctx = use(ToastContext);
  if (!ctx) throw new Error("useToast() must be used inside <ToastProvider>.");
  return ctx;
}

const toneBar: Record<ToastTone, string> = {
  neutral: "border-l-border-strong",
  success: "border-l-success",
  warning: "border-l-warning",
  danger: "border-l-danger",
};

export interface ToastProviderProps {
  children: ReactNode;
  /** Maximum visible toasts; the oldest is dropped beyond this (default 3). */
  max?: number;
}

let counter = 0;

/**
 * Toast system implementing `Notifier`. Renders one region (role=region, "Notifications") with
 * polite/assertive live regions. Toasts pause while hovered or focused. Never put vault secrets
 * in toast text (Phase 15 privacy rule).
 */
export function ToastProvider({ children, max = 3 }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (input: ToastInput) => {
      counter += 1;
      const id = `pv-toast-${counter}`;
      const record: ToastRecord = {
        id,
        title: input.title,
        description: input.description,
        tone: input.tone ?? "neutral",
        action: input.action,
        duration: input.duration ?? DEFAULT_TOAST_DURATION,
      };
      setToasts((list) => [...list, record].slice(-max));
      return id;
    },
    [max],
  );

  const notifier = useMemo<Notifier>(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext value={notifier}>
      {children}
      <ToastRegion toasts={toasts} onDismiss={dismiss} />
    </ToastContext>
  );
}

function ToastRegion({ toasts, onDismiss }: { toasts: ToastRecord[]; onDismiss: (id: string) => void }) {
  const isClient = useIsClient();
  // Follow the top modal: content outside an open modal <dialog> is inert and not announced.
  const topModal = useSyncExternalStore(subscribeModals, getTopModal, () => null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;

  if (!isClient) return null;

  const announce = (tone: "polite" | "assertive") =>
    toasts
      .filter((t) => (t.tone === "danger") === (tone === "assertive"))
      .map((t) => <p key={t.id}>{t.description ? `${t.title}. ${t.description}` : t.title}</p>);

  return createPortal(
    <section
      role="region"
      aria-label="Notifications"
      className={cx(
        "pointer-events-none fixed inset-x-4 z-[60] flex flex-col items-center gap-2",
        "bottom-[calc(var(--pv-bottom-offset,0px)+env(safe-area-inset-bottom)+1rem)]",
        "md:left-auto md:right-6 md:w-96 md:items-end",
      )}
    >
      <div aria-live="polite" aria-atomic="false" className="sr-only">
        {announce("polite")}
      </div>
      <div aria-live="assertive" aria-atomic="false" className="sr-only">
        {announce("assertive")}
      </div>
      {toasts.length > 0 ? (
        <ol
          className="flex w-full max-w-sm flex-col gap-2"
          onPointerEnter={() => setHovered(true)}
          onPointerLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
          }}
        >
          {toasts.map((t) => (
            <ToastItem key={t.id} toast={t} paused={paused} onDismiss={onDismiss} />
          ))}
        </ol>
      ) : null}
    </section>,
    topModal ?? document.body,
  );
}

function ToastItem({
  toast,
  paused,
  onDismiss,
}: {
  toast: ToastRecord;
  paused: boolean;
  onDismiss: (id: string) => void;
}) {
  const remaining = useRef(toast.duration);

  useEffect(() => {
    if (paused || toast.duration === 0) return;
    const started = Date.now();
    const timer = window.setTimeout(() => onDismiss(toast.id), Math.max(0, remaining.current));
    return () => {
      window.clearTimeout(timer);
      remaining.current -= Date.now() - started;
    };
  }, [paused, toast.duration, toast.id, onDismiss]);

  return (
    <li
      data-tone={toast.tone}
      className={cx(
        "pointer-events-auto flex w-full items-start gap-2 rounded-md border border-l-[3px] border-border bg-raised",
        "py-1 pl-4 pr-1 text-text shadow-2",
        "transition-[opacity,translate] duration-[var(--pv-dur-base)] ease-pv starting:translate-y-2 starting:opacity-0",
        toneBar[toast.tone],
      )}
    >
      <div className="min-w-0 flex-1 break-words py-2.5">
        <p className="text-sm font-medium text-pretty">{toast.title}</p>
        {toast.description ? <p className="mt-0.5 text-sm text-muted text-pretty">{toast.description}</p> : null}
      </div>
      {toast.action ? (
        <button
          type="button"
          className="min-h-touch shrink-0 touch-manipulation rounded-md px-3 text-sm font-medium text-accent hover:bg-sunken"
          onClick={() => {
            toast.action?.run();
            onDismiss(toast.id);
          }}
        >
          {toast.action.label}
        </button>
      ) : null}
      <IconButton label="Dismiss notification" icon={<XIcon size={20} />} onClick={() => onDismiss(toast.id)} />
    </li>
  );
}
