"use client";

import { useEffect, useEffectEvent, useState, type RefObject } from "react";
import { agreedScan, parseCardText, type CardScan } from "@/lib/card-scan/parse";
import { openCardReader, type CardReader } from "@/lib/card-scan/reader";

export type CardScanStatus = "starting" | "scanning" | "number-found" | "denied" | "no-camera" | "failed";

const EXTRA_READS = 5;

function cameraFailure(error: unknown): CardScanStatus {
  const name = error instanceof DOMException ? error.name : "";
  return name === "NotAllowedError" || name === "SecurityError" ? "denied" : "no-camera";
}

export function useCardScan(videoRef: RefObject<HTMLVideoElement | null>, onScan: (scan: CardScan) => void) {
  const [status, setStatus] = useState<CardScanStatus>("starting");
  const finish = useEffectEvent((scan: CardScan) => onScan(scan));

  useEffect(() => {
    let active = true;
    let stream: MediaStream | null = null;
    let reader: CardReader | null = null;

    function release() {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      reader?.close();
      reader = null;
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
      video.srcObject = opened;
      await video.play();
    }

    async function readUntilAgreed(video: HTMLVideoElement) {
      const opened = await openCardReader();
      if (!active) {
        opened.close();
        return;
      }
      reader = opened;
      setStatus("scanning");
      const reads: CardScan[] = [];
      let extra = 0;
      while (active) {
        const read = parseCardText(await opened.read(video));
        if (!active) return;
        reads.push(read);
        const scan = agreedScan(reads);
        if (!scan.number) continue;
        setStatus("number-found");
        if (scan.expiry || extra >= EXTRA_READS) {
          release();
          finish(scan);
          return;
        }
        extra += 1;
      }
    }

    async function run() {
      const video = videoRef.current;
      if (!video) return;
      try {
        await openCamera(video);
      } catch (error) {
        release();
        if (active) setStatus(cameraFailure(error));
        return;
      }
      if (!active) return;
      try {
        await readUntilAgreed(video);
      } catch {
        release();
        if (active) setStatus("failed");
      }
    }

    void run();
    return () => {
      active = false;
      release();
    };
  }, [videoRef]);

  return status;
}
