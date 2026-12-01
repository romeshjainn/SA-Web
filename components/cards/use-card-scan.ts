"use client";

import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import type { CardScanEngine } from "@/lib/card-scan/engine";
import { captureFrame, frameHint, type FrameHint } from "@/lib/card-scan/frame";
import { CardTally, type CardScan } from "@/lib/card-scan/parse";
import type { TextBox } from "@/lib/card-scan/text-lines";

export type CardScanPhase = "camera" | "loading" | "looking" | "reading" | "expiry" | "done" | "denied" | "no-camera" | "failed";

export type CardScanState = {
  phase: CardScanPhase;
  progress: number;
  found: CardScan;
  boxes: TextBox[];
  hint: FrameHint | null;
  torch: boolean | null;
};

type TorchConstraint = MediaTrackConstraintSet & { torch?: boolean; focusMode?: string };

const EXPIRY_READS = 12;
const HINT_AFTER_READS = 4;
const DONE_PAUSE_MS = 450;
const IDLE: CardScanState = { phase: "camera", progress: 0, found: {}, boxes: [], hint: null, torch: null };

function cameraFailure(error: unknown): CardScanPhase {
  const name = error instanceof DOMException ? error.name : "";
  return name === "NotAllowedError" || name === "SecurityError" ? "denied" : "no-camera";
}

export function useCardScan(videoRef: RefObject<HTMLVideoElement | null>, engine: CardScanEngine, onScan: (scan: CardScan) => void) {
  const [state, setState] = useState(IDLE);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  const finish = useEffectEvent((scan: CardScan) => onScan(scan));

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const patch = (next: Partial<CardScanState>) => {
      if (active) setState((current) => ({ ...current, ...next }));
    };

    const unwatch = engine.watch((progress) => patch({ progress }));

    function release() {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      trackRef.current = null;
    }

    async function openCamera(video: HTMLVideoElement) {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("No camera API");
      const opened = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      });
      if (!active) {
        opened.getTracks().forEach((track) => track.stop());
        return;
      }
      stream = opened;
      const [track] = opened.getVideoTracks();
      trackRef.current = track;
      const abilities = (track.getCapabilities?.() ?? {}) as { torch?: boolean; focusMode?: string[] };
      if (abilities.focusMode?.includes("continuous")) {
        const focus: TorchConstraint = { focusMode: "continuous" };
        await track.applyConstraints({ advanced: [focus] }).catch(() => undefined);
      }
      video.srcObject = opened;
      await video.play();
      patch({ torch: abilities.torch ? false : null });
    }

    async function readCard(video: HTMLVideoElement) {
      const canvas = document.createElement("canvas");
      const tally = new CardTally();
      let expiryReads = 0;
      let empty = 0;
      patch({ phase: "looking" });
      while (active) {
        const picture = captureFrame(video, canvas);
        if (!picture) {
          await new Promise((resolve) => setTimeout(resolve, 50));
          continue;
        }
        const hint = frameHint(picture);
        const reads = await engine.read(picture);
        if (!active) return;
        tally.add(reads);
        const found = tally.result();
        empty = tally.sawDigits() ? 0 : empty + 1;
        const complete = Boolean(found.number && found.expiry);
        if (found.number) expiryReads += 1;
        const finished = complete || expiryReads > EXPIRY_READS;
        patch({
          phase: finished ? "done" : found.number ? "expiry" : tally.sawDigits() ? "reading" : "looking",
          found,
          boxes: reads.filter((read) => read.confidence > 0.6).map((read) => read.box),
          hint: empty >= HINT_AFTER_READS ? hint : null,
        });
        if (!finished) continue;
        canvas.width = 0;
        video.pause();
        release();
        timer = setTimeout(() => finish(found), DONE_PAUSE_MS);
        return;
      }
    }

    async function run() {
      const video = videoRef.current;
      if (!video) return;
      try {
        await openCamera(video);
      } catch (error) {
        release();
        patch({ phase: cameraFailure(error) });
        return;
      }
      if (!active) return;
      try {
        patch({ phase: "loading", progress: engine.progress });
        await engine.ready;
        if (active) await readCard(video);
      } catch {
        release();
        patch({ phase: "failed" });
      }
    }

    void run();
    return () => {
      active = false;
      unwatch();
      clearTimeout(timer);
      release();
    };
  }, [videoRef, engine]);

  async function toggleTorch() {
    const next = !state.torch;
    const light: TorchConstraint = { torch: next };
    try {
      await trackRef.current?.applyConstraints({ advanced: [light] });
      setState((current) => ({ ...current, torch: next }));
    } catch {
      setState((current) => ({ ...current, torch: null }));
    }
  }

  return { state, toggleTorch };
}
