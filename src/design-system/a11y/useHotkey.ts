"use client";

import { useEffect, useEffectEvent } from "react";

export interface ParsedHotkey {
  key: string;
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
}

export interface HotkeyOptions {
  enabled?: boolean;
  /**
   * Fire while focus is in a text field. Default: only combos with mod/ctrl/meta/alt fire there,
   * so plain keys like "/" never hijack typing.
   */
  allowInInputs?: boolean;
  /** Override platform detection (tests, or forcing a convention). */
  platform?: "apple" | "other";
}

/** Parses "mod+k", "shift+?", "Escape", "ctrl+alt+l". `mod` = Cmd on Apple platforms, Ctrl elsewhere. */
export function parseHotkey(combo: string): ParsedHotkey {
  const parts = combo
    .split("+")
    .map((part) => part.trim())
    .filter(Boolean);
  const key = (parts.pop() ?? "").toLowerCase();
  const mods = new Set(parts.map((part) => part.toLowerCase()));
  return {
    key: key === "esc" ? "escape" : key === "space" ? " " : key,
    mod: mods.has("mod"),
    ctrl: mods.has("ctrl") || mods.has("control"),
    meta: mods.has("meta") || mods.has("cmd"),
    alt: mods.has("alt") || mods.has("option"),
    shift: mods.has("shift"),
  };
}

export function isApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? nav.platform ?? "";
  return /mac|iphone|ipad|ipod/i.test(platform);
}

export function matchesHotkey(event: KeyboardEvent, hotkey: ParsedHotkey, apple: boolean): boolean {
  if (event.key.toLowerCase() !== hotkey.key) return false;
  const wantCtrl = hotkey.ctrl || (hotkey.mod && !apple);
  const wantMeta = hotkey.meta || (hotkey.mod && apple);
  if (event.ctrlKey !== wantCtrl || event.metaKey !== wantMeta || event.altKey !== hotkey.alt) return false;
  // Shift is implied by symbols such as "?"; enforce it only for letters/digits/named keys.
  const symbol = hotkey.key.length === 1 && !/[a-z0-9]/.test(hotkey.key);
  return symbol ? !hotkey.shift || event.shiftKey : event.shiftKey === hotkey.shift;
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return true;
  if (target instanceof HTMLInputElement) {
    return !["button", "checkbox", "radio", "submit", "reset", "range", "color", "file"].includes(target.type);
  }
  return false;
}

/** Global keyboard shortcut on `document`. The handler always sees the latest props/state. */
export function useHotkey(
  combo: string,
  handler: (event: KeyboardEvent) => void,
  { enabled = true, allowInInputs = false, platform }: HotkeyOptions = {},
): void {
  const onHotkey = useEffectEvent(handler);

  useEffect(() => {
    if (!enabled) return;
    const hotkey = parseHotkey(combo);
    const apple = platform ? platform === "apple" : isApplePlatform();
    const hasModifier = hotkey.mod || hotkey.ctrl || hotkey.meta || hotkey.alt;

    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing) return;
      if (!matchesHotkey(event, hotkey, apple)) return;
      if (isTypingTarget(event.target) && !allowInInputs && !hasModifier) return;
      event.preventDefault();
      onHotkey(event);
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [combo, enabled, allowInInputs, platform]);
}
