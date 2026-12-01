"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { sameAmount } from "@/lib/balances";
import { moneyToInput, parseMoney, validateMoney } from "@/lib/validation";
import { MoneyInput } from "@/components/common/money-input";

type BalanceInputProps = {
  id: string;
  label: string;
  value: number | undefined;
  max?: number;
  show: boolean;
  onCommit: (amount: number) => void;
  onEnter?: (input: HTMLInputElement) => void;
  onClose?: () => void;
  autoFocus?: boolean;
  className?: string;
} & Pick<React.ComponentProps<"input">, "enterKeyHint" | "aria-describedby">;

function changedAmount(draft: string, value: number | undefined, max?: number) {
  const amount = validateMoney(draft, { max }) ? undefined : parseMoney(draft);
  return amount === undefined || sameAmount(amount, value) ? undefined : amount;
}

export function BalanceInput({
  id,
  label,
  value,
  max,
  show,
  onCommit,
  onEnter,
  onClose,
  autoFocus = false,
  enterKeyHint = "done",
  className,
  "aria-describedby": describedBy,
}: BalanceInputProps) {
  const input = useRef<HTMLInputElement>(null);
  const pending = useRef<string | null>(null);
  const cancelled = useRef(false);
  const latest = useRef({ value, max, onCommit });
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    latest.current = { value, max, onCommit };
  });

  useEffect(() => {
    if (autoFocus) input.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    function flush() {
      if (pending.current === null) return;
      const amount = changedAmount(pending.current, latest.current.value, latest.current.max);
      if (amount !== undefined) latest.current.onCommit(amount);
    }
    function flushWhenHidden() {
      if (document.visibilityState === "hidden") flush();
    }
    document.addEventListener("visibilitychange", flushWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", flushWhenHidden);
      flush();
    };
  }, []);

  function change(next: string | null) {
    pending.current = next;
    setDraft(next);
    setError(null);
  }

  function handleFocus() {
    if (pending.current === null) change(moneyToInput(value));
    requestAnimationFrame(() => {
      if (document.activeElement === input.current) input.current?.select();
    });
  }

  function handleBlur() {
    const typed = cancelled.current ? null : pending.current;
    cancelled.current = false;
    const found = typed === null ? null : validateMoney(typed, { max });
    if (found) {
      setError(found);
      return;
    }
    change(null);
    const amount = typed === null ? undefined : changedAmount(typed, value, max);
    if (amount !== undefined) onCommit(amount);
    onClose?.();
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      if (onEnter) onEnter(event.currentTarget);
      else event.currentTarget.blur();
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelled.current = true;
      event.currentTarget.blur();
    }
  }

  return (
    <div className={cn("min-w-0", className)}>
      <MoneyInput
        ref={input}
        id={id}
        data-balance-input=""
        aria-label={label}
        aria-invalid={error ? true : undefined}
        aria-describedby={[error && `${id}-error`, describedBy].filter(Boolean).join(" ") || undefined}
        enterKeyHint={enterKeyHint}
        placeholder={!show && value !== undefined ? "••••••" : "0"}
        value={draft ?? (show ? moneyToInput(value) : "")}
        onValueChange={change}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className="text-right"
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-right text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
