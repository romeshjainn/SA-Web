"use client";

import { useEffect, useRef } from "react";
import { CameraOff, Check, Flashlight, LoaderCircle, Lock } from "lucide-react";
import type { CardScanEngine } from "@/lib/card-scan/engine";
import { FRAME_HEIGHT, FRAME_WIDTH, type FrameHint } from "@/lib/card-scan/frame";
import type { CardScan } from "@/lib/card-scan/parse";
import { maskCardNumber } from "@/lib/validation/card";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CardScanStep, type CardScanStepState } from "@/components/cards/card-scan-step";
import { useCardScan, type CardScanPhase } from "@/components/cards/use-card-scan";

type CardScannerPanelProps = {
  engine: CardScanEngine;
  onScan: (scan: CardScan) => void;
  onCancel: () => void;
  onRetry: () => void;
};

const MESSAGES: Record<CardScanPhase, string> = {
  camera: "Starting the camera…",
  loading: "Loading the scanner…",
  looking: "Looking for a card number…",
  reading: "Reading the card number. Hold still…",
  expiry: "Number found. Reading the expiry…",
  done: "Card read",
  denied: "Camera access is blocked. Allow it in your browser settings, or enter the details below.",
  "no-camera": "No camera is available here. Enter the details below.",
  failed: "The scanner couldn't start. Check your connection, or enter the details below.",
};

const HINTS: Record<FrameHint, string> = {
  dark: "It's too dark. Add some light.",
  glare: "There's glare. Tilt the card slightly.",
  blurry: "The picture is blurry. Move the card back a little.",
};

const STOPPED: CardScanPhase[] = ["denied", "no-camera", "failed"];

export function CardScannerPanel({ engine, onScan, onCancel, onRetry }: CardScannerPanelProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const { state, toggleTorch } = useCardScan(videoRef, engine, onScan);
  const { phase, found, boxes, hint, torch } = state;
  const stopped = STOPPED.includes(phase);
  const percent = Math.round(state.progress * 100);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

  const opened = phase !== "camera";
  const loaded = opened && phase !== "loading";
  const steps: { label: string; value?: string; state: CardScanStepState }[] = [
    { label: "Camera", value: opened ? "Ready" : undefined, state: opened ? "done" : "active" },
    { label: "Scanner", value: loaded ? "Ready" : opened ? `${percent}%` : undefined, state: loaded ? "done" : opened ? "active" : "waiting" },
    {
      label: "Card number",
      value: found.number ? maskCardNumber(found.number) : phase === "reading" ? "Reading" : undefined,
      state: found.number ? "done" : loaded ? "active" : "waiting",
    },
    {
      label: "Expiry",
      value: found.expiry ?? (phase === "done" ? "Not found" : undefined),
      state: found.expiry ? "done" : loaded && phase !== "done" ? "active" : "waiting",
    },
  ];

  return (
    <div
      ref={panelRef}
      tabIndex={-1}
      role="group"
      aria-label="Card scanner"
      data-vaul-no-drag
      className="overflow-hidden rounded-xl border bg-card focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <div className={cn("relative aspect-[1.586] bg-muted", stopped && "hidden")}>
        <video ref={videoRef} muted playsInline aria-label="Camera preview" className="size-full object-cover" />
        <svg aria-hidden viewBox={`0 0 ${FRAME_WIDTH} ${FRAME_HEIGHT}`} className="pointer-events-none absolute inset-0 size-full">
          {boxes.map((box, index) => (
            <rect
              key={index}
              x={box.x - box.width / 2}
              y={box.y - box.height / 2}
              width={box.width}
              height={box.height}
              rx={8}
              transform={`rotate(${(box.angle * 180) / Math.PI} ${box.x} ${box.y})`}
              className="fill-success/15 stroke-success stroke-3"
            />
          ))}
        </svg>
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-3 rounded-xl border-2 transition-colors duration-200 motion-reduce:transition-none",
            found.number ? "border-success" : "border-white/80",
          )}
        />
        {torch !== null && (
          <Button
            type="button"
            variant="secondary"
            size="icon"
            aria-label="Flashlight"
            aria-pressed={torch}
            onClick={toggleTorch}
            className="absolute right-5 bottom-5 size-11 rounded-full aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            <Flashlight className="size-5" aria-hidden />
          </Button>
        )}
      </div>

      <div className="space-y-4 p-4">
        <div role="status" className="space-y-1">
          <p className="flex items-start gap-2 text-sm font-medium">
            {stopped ? (
              <CameraOff className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            ) : phase === "done" ? (
              <Check className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
            ) : (
              <LoaderCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground motion-safe:animate-spin" aria-hidden />
            )}
            {MESSAGES[phase]}
          </p>
          {hint && <p className="pl-6 text-xs text-muted-foreground">{HINTS[hint]}</p>}
        </div>

        {!stopped && (
          <>
            {phase === "loading" && (
              <progress
                value={percent}
                max={100}
                aria-label="Loading the scanner"
                className="block h-1 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
              />
            )}
            <ol className="divide-y rounded-lg border px-3">
              {steps.map((step) => (
                <CardScanStep key={step.label} {...step} />
              ))}
            </ol>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="size-3.5 shrink-0" aria-hidden />
              Read on this device. The picture is never saved or uploaded.
            </p>
          </>
        )}

        <div className="flex gap-2">
          <Button type="button" variant="outline" className="h-11 flex-1" onClick={onCancel}>
            {stopped ? "Enter manually" : "Cancel scan"}
          </Button>
          {stopped && (
            <Button type="button" className="h-11 flex-1" onClick={onRetry}>
              Try again
            </Button>
          )}
          {phase === "expiry" && (
            <Button type="button" className="h-11 flex-1" onClick={() => onScan(found)}>
              Use number only
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
