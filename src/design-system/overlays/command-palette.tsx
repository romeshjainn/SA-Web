"use client";

import {
  createElement,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";
import type { ModuleRoute, QuickAction } from "@/core/module-registry/types";
import { getIcon, SearchIcon } from "@/design-system/icons";
import { cx } from "@/design-system/utils/cx";
import { fuzzyMatch, highlightSegments } from "./fuzzy";
import { ModalClose, ModalRoot, ModalSurface, ModalTitle, modalMotion, modalReset } from "./modal";

export interface PaletteItem {
  id: string;
  label: string;
  /** Secondary text, e.g. a path or record type. */
  hint?: string;
  keywords?: readonly string[];
  href?: string;
  run?: () => void | Promise<void>;
  /** e.g. "mod+shift+p". */
  shortcut?: string;
  /** Icon name from the design-system icon set (see `getIcon`); unknown names render nothing. */
  icon?: string;
}

export interface PaletteGroup {
  group: string;
  items: PaletteItem[];
}

/** Async result provider (Phase 05 search plugs in here). Abort when `signal` fires. */
export type PaletteSource = (query: string, signal: AbortSignal) => Promise<PaletteGroup[]>;

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions?: readonly QuickAction[];
  routes?: readonly ModuleRoute[];
  /** Keep this array referentially stable (memoise) — it is an effect dependency. */
  sources?: readonly PaletteSource[];
  /** Router navigation for items with an href (the shell passes `router.push`). */
  onNavigate: (href: string) => void;
  placeholder?: string;
}

const EMPTY_ACTIONS: readonly QuickAction[] = [];
const EMPTY_ROUTES: readonly ModuleRoute[] = [];
const EMPTY_SOURCES: readonly PaletteSource[] = [];
const SOURCE_DEBOUNCE_MS = 150;

/** Toggle/open the palette with Ctrl+K (Windows/Linux) or Cmd+K (macOS). */
export function useCommandPaletteShortcut(onTrigger: () => void, enabled = true): void {
  const trigger = useEffectEvent(onTrigger);
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        trigger();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}

/**
 * Command palette shell: combobox + grouped listbox. Full-screen on mobile, centred dialog on
 * desktop. Data comes from props (the shell passes registry data); it never imports the registry.
 */
export function CommandPalette({ open, onOpenChange, placeholder = "Search or jump to…", ...rest }: CommandPaletteProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <ModalRoot open={open} onOpenChange={onOpenChange}>
      <ModalSurface
        initialFocusRef={inputRef}
        className={cx(
          modalReset,
          "inset-0 h-dvh w-full flex-col overflow-hidden open:flex",
          "md:bottom-auto md:top-[12vh] md:mx-auto md:h-auto md:max-h-[min(34rem,76dvh)] md:w-[min(40rem,calc(100vw-2rem))]",
          "md:rounded-lg md:border md:border-border md:shadow-2",
          modalMotion,
        )}
      >
        <ModalTitle className="sr-only">Command palette</ModalTitle>
        <PaletteBody inputRef={inputRef} placeholder={placeholder} onOpenChange={onOpenChange} {...rest} />
      </ModalSurface>
    </ModalRoot>
  );
}

interface Ranked {
  item: PaletteItem;
  indices: number[];
  score: number;
}

function rank(query: string, items: PaletteItem[]): Ranked[] {
  if (!query.trim()) return items.map((item) => ({ item, indices: [], score: 0 }));
  const out: Ranked[] = [];
  for (const item of items) {
    const onLabel = fuzzyMatch(query, item.label);
    let best: Ranked | null = onLabel ? { item, indices: onLabel.indices, score: onLabel.score } : null;
    for (const kw of [...(item.keywords ?? []), item.hint ?? ""]) {
      const m = kw ? fuzzyMatch(query, kw) : null;
      if (m && (!best || m.score * 0.8 > best.score)) best = { item, indices: [], score: m.score * 0.8 };
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Decorative leading icon for a palette row, resolved by name; renders nothing for unknown names. */
function PaletteItemIcon({ name }: { name: string | undefined }) {
  const icon = getIcon(name);
  // createElement: the component comes from a static, module-level lookup table (not created in render).
  return icon ? createElement(icon, { size: 20, className: "shrink-0 text-subtle" }) : null;
}

function formatShortcut(shortcut: string, mac: boolean): string {
  return shortcut
    .split("+")
    .map((k) => {
      const key = k.trim().toLowerCase();
      if (key === "mod") return mac ? "⌘" : "Ctrl";
      if (key === "shift") return mac ? "⇧" : "Shift";
      if (key === "alt") return mac ? "⌥" : "Alt";
      return key.length === 1 ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1);
    })
    .join(mac ? "" : "+");
}

function PaletteBody({
  inputRef,
  placeholder,
  onOpenChange,
  onNavigate,
  actions = EMPTY_ACTIONS,
  routes = EMPTY_ROUTES,
  sources = EMPTY_SOURCES,
}: Omit<CommandPaletteProps, "open"> & { inputRef: RefObject<HTMLInputElement | null>; placeholder: string }) {
  const baseId = useId();
  const listId = `${baseId}-list`;
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [remote, setRemote] = useState<{ query: string; groups: PaletteGroup[] }>({ query: "", groups: [] });
  const q = query.trim();
  const mac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);

  const localItems = useMemo(() => {
    const byOrder = <T extends { order?: number }>(list: readonly T[]) =>
      list.toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0));
    return {
      actions: byOrder(actions).map<PaletteItem>((a) => ({
        id: `action:${a.id}`,
        label: a.label,
        keywords: a.keywords,
        href: a.href,
        run: a.run,
        shortcut: a.shortcut,
        icon: a.icon,
      })),
      routes: byOrder(routes).map<PaletteItem>((r) => ({
        id: `route:${r.path}`,
        label: r.label,
        hint: r.path,
        href: r.path,
        icon: r.icon,
      })),
    };
  }, [actions, routes]);

  useEffect(() => {
    if (!q || sources.length === 0) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const settled = await Promise.allSettled(sources.map((source) => source(q, controller.signal)));
      if (controller.signal.aborted) return;
      setRemote({ query: q, groups: settled.flatMap((r) => (r.status === "fulfilled" ? r.value : [])) });
    }, SOURCE_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [q, sources]);

  const loading = q.length > 0 && sources.length > 0 && remote.query !== q;

  const groups = useMemo(() => {
    const local: { group: string; ranked: Ranked[] }[] = [
      { group: "Quick actions", ranked: rank(q, localItems.actions) },
      { group: "Navigate", ranked: rank(q, localItems.routes) },
    ];
    const fromSources =
      q && remote.query === q
        ? remote.groups.map((g) => ({
            group: g.group,
            ranked: g.items.map((item) => ({ item, indices: fuzzyMatch(q, item.label)?.indices ?? [], score: 0 })),
          }))
        : [];
    let index = 0;
    return [...local, ...fromSources]
      .filter((g) => g.ranked.length > 0)
      .map((g) => ({ group: g.group, options: g.ranked.map((r) => ({ ...r, index: index++ })) }));
  }, [q, localItems, remote]);

  const count = groups.reduce((n, g) => n + g.options.length, 0);
  const activeIndex = count === 0 ? -1 : Math.min(active, count - 1);
  const optionId = (i: number) => `${baseId}-opt-${i}`;

  useEffect(() => {
    if (activeIndex < 0) return;
    document.getElementById(optionId(activeIndex))?.scrollIntoView?.({ block: "nearest" });
    // optionId is derived from baseId, which is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex]);

  const select = (item: PaletteItem) => {
    onOpenChange(false);
    if (item.run) void item.run();
    else if (item.href) onNavigate(item.href);
  };

  const findOption = (i: number) => {
    for (const g of groups) for (const o of g.options) if (o.index === i) return o.item;
    return undefined;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (count === 0) return;
      const delta = e.key === "ArrowDown" ? 1 : -1;
      setActive((activeIndex + delta + count) % count);
    } else if (e.key === "Enter") {
      const item = findOption(activeIndex);
      if (item) {
        e.preventDefault();
        select(item);
      }
    }
  };

  return (
    <>
      <div className="flex shrink-0 items-center gap-2 border-b border-border pl-4 pr-2 pt-[env(safe-area-inset-top)] transition-colors duration-[var(--pv-dur-fast)] ease-pv has-[input:focus-visible]:border-accent md:pt-0">
        <SearchIcon size={20} className="shrink-0 text-subtle" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
          aria-label="Search commands and pages"
          placeholder={placeholder}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-14 min-w-0 flex-1 bg-transparent text-base text-text outline-none placeholder:text-subtle"
        />
        <ModalClose tone="ghost" className="md:hidden">
          Cancel
        </ModalClose>
        <kbd className="hidden shrink-0 rounded-sm border border-border px-1.5 py-0.5 font-mono text-xs text-subtle md:inline">
          Esc
        </kbd>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        <div id={listId} role="listbox" aria-label="Results">
        {groups.map((g, gi) => {
          const labelId = `${baseId}-group-${gi}`;
          return (
            <div key={`${g.group}-${gi}`} role="group" aria-labelledby={labelId} className="pb-1">
              <div id={labelId} role="presentation" className="px-3 pb-1 pt-3 text-xs font-medium text-subtle">
                {g.group}
              </div>
              {g.options.map(({ item, indices, index }) => (
                <div
                  key={item.id}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === activeIndex}
                  onPointerMove={() => index !== activeIndex && setActive(index)}
                  onClick={() => select(item)}
                  className="flex min-h-touch cursor-pointer touch-manipulation items-center gap-3 rounded-md px-3 text-sm text-text aria-selected:bg-sunken"
                >
                  <PaletteItemIcon name={item.icon} />
                  <span className="min-w-0 truncate">
                    {highlightSegments(item.label, indices).map((s, i) =>
                      s.match ? (
                        <span key={i} className="font-semibold text-accent">
                          {s.text}
                        </span>
                      ) : (
                        <span key={i}>{s.text}</span>
                      ),
                    )}
                  </span>
                  {item.hint ? <span className="min-w-0 truncate text-xs text-subtle">{item.hint}</span> : null}
                  {item.shortcut ? (
                    <kbd className="ml-auto shrink-0 font-mono text-xs text-subtle">{formatShortcut(item.shortcut, mac)}</kbd>
                  ) : null}
                </div>
              ))}
            </div>
          );
        })}
        </div>
        {count === 0 && !loading ? (
          <p className="px-4 py-10 text-center text-sm text-muted">
            {q ? `No matches for “${q}”. Try fewer letters or another word.` : "Nothing to show yet."}
          </p>
        ) : null}
      </div>

      <p role="status" className={cx("shrink-0 px-4 py-2 text-xs text-subtle", loading ? "" : "sr-only")}>
        {loading ? "Searching…" : q ? `${count} ${count === 1 ? "result" : "results"}` : ""}
      </p>
    </>
  );
}
