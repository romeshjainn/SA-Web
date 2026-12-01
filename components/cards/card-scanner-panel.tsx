"use client";

import { useEffect, useRef } from "react";
import { CameraOff, Lock } from "lucide-react";
import type { CardScan } from "@/lib/card-scan/parse";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useCardScan, type CardScanStatus } from "@/components/cards/use-card-scan";

type CardScannerPanelProps = {
  onScan: (scan: CardScan) => void;
  onCancel: () => void;
  onRetry: () => void;
};

const MESSAGES: Record<CardScanStatus, string> = {
  starting: "Starting the camera…",
  scanning: "Fit the side with the card number inside the frame",
  "number-found": "Number found. Hold still for the expiry",
  denied: "Camera access is blocked. Allow it in your browser settings, or enter the details below.",
  "no-camera": "No camera is available here. Enter the details below.",
  failed: "The scanner couldn't start. Check your connection, or enter the details below.",
};

const STOPPED: CardScanStatus[] = ["denied", "no-camera", "failed"];

export function CardScannerPanel({ onScan, onCancel, onRetry }: CardScannerPanelProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const status = useCardScan(videoRef, onScan);
  const stopped = STOPPED.includes(status);

  useEffect(() => {
    panelRef.current?.focus();
  }, []);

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
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-4 rounded-xl border-2 transition-colors duration-200 motion-reduce:transition-none",
            status === "number-found" ? "border-success" : "border-white/80",
          )}
        />
      </div>
      <div className="space-y-3 p-4">
        <p role="status" className="flex items-start gap-2 text-sm font-medium">
          {stopped && <CameraOff className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />}
          {MESSAGES[status]}
        </p>
        {!stopped && (
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="size-3.5 shrink-0" aria-hidden />
            Read on this device. The picture is never saved or uploaded.
          </p>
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
        </div>
      </div>
    </div>
  );
}
