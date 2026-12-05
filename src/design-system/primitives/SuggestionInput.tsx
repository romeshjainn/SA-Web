"use client";

import { useId, useState, type ChangeEvent, type ComponentProps, type KeyboardEvent } from "react";
import { cx } from "../utils/cx";
import { controlClasses, useFieldContext, useFieldControl } from "./Field";

export interface Suggestion {
  value: string;
  label?: string;
}

export interface SuggestionInputProps
  extends Omit<ComponentProps<"input">, "value" | "defaultValue" | "role" | "list"> {
  /**
   * Known values offered as you type (e.g. emails/phones already used in the vault — Phase 06, A02).
   * When provided, the input becomes an ARIA 1.2 combobox with a listbox popup.
   */
  suggestions?: Suggestion[];
  value?: string;
  defaultValue?: string;
  /** Called with the new text, whether typed or picked from the list. */
  onValueChange?: (value: string) => void;
}

/** Case-insensitive match on value or label; exact matches of the current text are omitted. */
export function filterSuggestions(suggestions: Suggestion[], query: string): Suggestion[] {
  const q = query.trim().toLowerCase();
  return suggestions.filter((s) => {
    const value = s.value.toLowerCase();
    if (q && value === q) return false;
    return !q || value.includes(q) || (s.label?.toLowerCase().includes(q) ?? false);
  });
}

/**
 * Text input with an optional suggestion listbox (role=combobox, aria-expanded, aria-controls,
 * aria-activedescendant). Keys: ArrowDown/ArrowUp move (and open), Enter picks, Escape closes,
 * Home/End keep their text-editing meaning. Focus always stays in the input.
 */
export function SuggestionInput({
  suggestions,
  value,
  defaultValue = "",
  onValueChange,
  onChange,
  onKeyDown,
  onBlur,
  className,
  ...props
}: SuggestionInputProps) {
  const merged = useFieldControl(props);
  const fieldLabelId = useFieldContext()?.labelId;
  const autoId = useId();
  const inputId = merged.id ?? `${autoId}-input`;
  const listId = `${autoId}-listbox`;
  const [inner, setInner] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const text = value ?? inner;

  const enabled = suggestions !== undefined;
  const matches = enabled ? filterSuggestions(suggestions, text) : [];
  const expanded = enabled && open && matches.length > 0;
  const activeIndex = expanded && active < matches.length ? active : -1;

  function commit(next: string) {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    onChange?.(event);
    commit(event.target.value);
    setOpen(true);
    setActive(-1);
  }

  function pick(index: number) {
    const choice = matches[index];
    if (!choice) return;
    commit(choice.value);
    setOpen(false);
    setActive(-1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || !enabled) return;
    switch (event.key) {
      case "ArrowDown": {
        event.preventDefault();
        if (!expanded) {
          setOpen(true);
          setActive(0);
        } else {
          setActive((activeIndex + 1) % matches.length);
        }
        break;
      }
      case "ArrowUp": {
        event.preventDefault();
        if (!expanded) {
          setOpen(true);
          setActive(matches.length - 1);
        } else {
          setActive(activeIndex <= 0 ? matches.length - 1 : activeIndex - 1);
        }
        break;
      }
      case "Enter": {
        if (expanded && activeIndex >= 0) {
          event.preventDefault();
          pick(activeIndex);
        }
        break;
      }
      case "Escape": {
        if (expanded) {
          event.preventDefault();
          setOpen(false);
          setActive(-1);
        }
        break;
      }
      default:
        break;
    }
  }

  const input = (
    <input
      {...merged}
      id={inputId}
      value={text}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onBlur={(event) => {
        onBlur?.(event);
        setOpen(false);
        setActive(-1);
      }}
      className={cx(controlClasses, "py-2")}
      {...(enabled
        ? {
            role: "combobox",
            "aria-autocomplete": "list" as const,
            "aria-expanded": expanded,
            "aria-controls": listId,
            "aria-activedescendant": activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined,
          }
        : {})}
    />
  );

  return (
    <div className={cx("relative", className)}>
      {input}
      {enabled ? (
        <ul
          id={listId}
          role="listbox"
          aria-labelledby={fieldLabelId}
          aria-label={fieldLabelId ? undefined : "Suggestions"}
          hidden={!expanded}
          className={cx(
            "absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto overscroll-contain rounded-md",
            "border border-border bg-raised py-1 shadow-2",
          )}
        >
          {matches.map((s, i) => (
            <li
              key={s.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === activeIndex}
              // mousedown keeps focus in the input; click picks.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(i)}
              className={cx(
                "flex min-h-touch cursor-pointer flex-col justify-center px-3 py-1.5",
                i === activeIndex ? "bg-accent-soft text-text" : "text-text hover:bg-sunken",
              )}
            >
              <span className="truncate">{s.value}</span>
              {s.label ? <span className="truncate text-sm text-muted">{s.label}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
