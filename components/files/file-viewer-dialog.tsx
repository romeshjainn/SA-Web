"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export type ViewerItem = { id: string; name: string };

type FileViewerDialogProps = {
  items: ViewerItem[];
  activeId: string | null;
  onActiveChange: (id: string | null) => void;
  renderItem: (id: string) => React.ReactNode;
};

const ZOOM_CLASSES = ["size-full", "h-[150%] w-[150%]", "h-[200%] w-[200%]", "h-[300%] w-[300%]"];
const PINCH_STEP = 1.35;
const SWIPE_DISTANCE = 60;
const DOUBLE_TAP_MS = 300;

const stop = (event: React.SyntheticEvent) => event.stopPropagation();

function spread(touches: React.TouchList) {
  return Math.hypot(touches[0].clientX - touches[1].clientX, touches[0].clientY - touches[1].clientY);
}

function ViewerBody({ items, activeId, onActiveChange, renderItem }: FileViewerDialogProps & { activeId: string }) {
  const [zoom, setZoom] = useState(0);
  const [shownId, setShownId] = useState(activeId);
  const gesture = useRef<{ x: number; y: number; pinch: number; moved: boolean } | null>(null);
  const lastTap = useRef(0);
  const index = items.findIndex((item) => item.id === activeId);
  const item = items[index];

  if (shownId !== activeId) {
    setShownId(activeId);
    setZoom(0);
  }

  function go(step: number) {
    const next = items[index + step];
    if (next) onActiveChange(next.id);
  }

  function changeZoom(step: number) {
    setZoom((level) => Math.min(ZOOM_CLASSES.length - 1, Math.max(0, level + step)));
  }

  function touchStart(event: React.TouchEvent) {
    event.stopPropagation();
    const touch = event.touches[0];
    const pinching = event.touches.length === 2;
    gesture.current = { x: touch.clientX, y: touch.clientY, pinch: pinching ? spread(event.touches) : 0, moved: pinching };
  }

  function touchMove(event: React.TouchEvent) {
    event.stopPropagation();
    const state = gesture.current;
    if (!state) return;
    if (event.touches.length === 2 && state.pinch) {
      const distance = spread(event.touches);
      const ratio = distance / state.pinch;
      if (ratio < PINCH_STEP && ratio > 1 / PINCH_STEP) return;
      changeZoom(ratio > 1 ? 1 : -1);
      state.pinch = distance;
    } else if (Math.hypot(event.touches[0].clientX - state.x, event.touches[0].clientY - state.y) > 10) state.moved = true;
  }

  function touchEnd(event: React.TouchEvent) {
    event.stopPropagation();
    const state = gesture.current;
    if (!state || event.touches.length > 0) return;
    gesture.current = null;
    if (state.pinch) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - state.x;
    const dy = touch.clientY - state.y;
    if (zoom === 0 && Math.abs(dx) > SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
    if (state.moved || (event.target as HTMLElement).closest("button, input")) return;
    const doubleTap = event.timeStamp - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = doubleTap ? 0 : event.timeStamp;
    if (doubleTap) setZoom((level) => (level === 0 ? 2 : 0));
  }

  function keyDown(event: React.KeyboardEvent) {
    event.stopPropagation();
    if (event.target instanceof HTMLInputElement) return;
    if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "ArrowRight") go(1);
    else if (event.key === "+" || event.key === "=") changeZoom(1);
    else if (event.key === "-") changeZoom(-1);
  }

  if (!item) return null;

  return (
    <DialogPrimitive.Content
      aria-describedby={undefined}
      data-vaul-no-drag
      onClick={stop}
      onPointerDown={stop}
      onPointerMove={stop}
      onPointerUp={stop}
      onKeyDown={keyDown}
      className="fixed inset-0 z-60 flex h-dvh flex-col bg-background pt-[env(safe-area-inset-top)] text-foreground outline-none duration-200 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95"
    >
      <div className="flex h-14 shrink-0 items-center gap-1 border-b pr-1 pl-4">
        <div className="min-w-0 flex-1">
          <DialogPrimitive.Title className="truncate text-sm font-medium">{item.name}</DialogPrimitive.Title>
          {items.length > 1 && (
            <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
              {index + 1} of {items.length}
            </p>
          )}
        </div>
        <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Zoom out" disabled={zoom === 0} onClick={() => changeZoom(-1)}>
          <ZoomOut aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label="Zoom in"
          disabled={zoom === ZOOM_CLASSES.length - 1}
          onClick={() => changeZoom(1)}
        >
          <ZoomIn aria-hidden />
        </Button>
        <DialogPrimitive.Close asChild>
          <Button type="button" variant="ghost" size="icon" className="size-11" aria-label="Close preview">
            <X aria-hidden />
          </Button>
        </DialogPrimitive.Close>
      </div>

      <div
        onTouchStart={touchStart}
        onTouchMove={touchMove}
        onTouchEnd={touchEnd}
        className={cn("min-h-0 flex-1 overflow-auto overscroll-contain bg-muted", zoom === 0 ? "touch-pan-y" : "[touch-action:pan-x_pan-y]")}
      >
        <div key={activeId} className={cn("relative flex motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200", ZOOM_CLASSES[zoom])}>
          {renderItem(activeId)}
        </div>
      </div>

      {items.length > 1 && (
        <div className="flex shrink-0 items-center justify-between border-t px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]">
          <Button type="button" variant="ghost" className="h-11" disabled={index === 0} onClick={() => go(-1)}>
            <ChevronLeft aria-hidden />
            Previous
          </Button>
          <Button type="button" variant="ghost" className="h-11" disabled={index === items.length - 1} onClick={() => go(1)}>
            Next
            <ChevronRight aria-hidden />
          </Button>
        </div>
      )}
    </DialogPrimitive.Content>
  );
}

export function FileViewerDialog(props: FileViewerDialogProps) {
  const { activeId, onActiveChange } = props;
  return (
    <DialogPrimitive.Root open={activeId !== null} onOpenChange={(open) => !open && onActiveChange(null)}>
      <DialogPrimitive.Portal>{activeId !== null && <ViewerBody {...props} activeId={activeId} />}</DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
