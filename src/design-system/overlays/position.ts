/**
 * Minimal anchored positioning (no library): place a floating box below or above an anchor,
 * flip when the preferred side lacks room, and clamp into the viewport. Pure and testable.
 */
export type Side = "top" | "bottom";
export type Align = "start" | "center" | "end";

export interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export interface PositionInput {
  anchor: Rect;
  floating: { width: number; height: number };
  viewport: { width: number; height: number };
  side?: Side;
  align?: Align;
  /** Gap between anchor and floating box, px. */
  offset?: number;
  /** Minimum distance from viewport edges, px. */
  padding?: number;
}

export interface PositionResult {
  top: number;
  left: number;
  side: Side;
  /** Space available on the chosen side; apply as max-height so long menus scroll. */
  maxHeight: number;
}

export function computePosition({
  anchor,
  floating,
  viewport,
  side = "bottom",
  align = "start",
  offset = 6,
  padding = 8,
}: PositionInput): PositionResult {
  const spaceBelow = viewport.height - (anchor.top + anchor.height) - offset - padding;
  const spaceAbove = anchor.top - offset - padding;

  let chosen: Side = side;
  if (side === "bottom" && floating.height > spaceBelow && spaceAbove > spaceBelow) chosen = "top";
  if (side === "top" && floating.height > spaceAbove && spaceBelow > spaceAbove) chosen = "bottom";

  const maxHeight = Math.max(0, chosen === "bottom" ? spaceBelow : spaceAbove);
  const height = Math.min(floating.height, maxHeight);
  let top = chosen === "bottom" ? anchor.top + anchor.height + offset : anchor.top - offset - height;

  let left: number;
  if (align === "start") left = anchor.left;
  else if (align === "end") left = anchor.left + anchor.width - floating.width;
  else left = anchor.left + anchor.width / 2 - floating.width / 2;

  const maxLeft = viewport.width - floating.width - padding;
  left = Math.min(Math.max(left, padding), Math.max(padding, maxLeft));
  top = Math.max(top, padding);

  return { top: Math.round(top), left: Math.round(left), side: chosen, maxHeight: Math.floor(maxHeight) };
}
