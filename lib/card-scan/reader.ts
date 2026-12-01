import type { PSM } from "tesseract.js";

export type CardReader = {
  read: (video: HTMLVideoElement) => Promise<string>;
  close: () => void;
};

const CARD_RATIO = 1.586;
const READ_WIDTH = 1200;
const PASSES = ["11", "6"] as PSM[];

function drawFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
  const { videoWidth, videoHeight } = video;
  const width = Math.min(videoWidth, videoHeight * CARD_RATIO);
  const height = width / CARD_RATIO;
  canvas.width = READ_WIDTH;
  canvas.height = Math.round(READ_WIDTH / CARD_RATIO);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return;
  context.drawImage(video, (videoWidth - width) / 2, (videoHeight - height) / 2, width, height, 0, 0, canvas.width, canvas.height);

  const frame = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = frame.data;
  let total = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
    total += pixels[i];
  }
  const invert = total / (pixels.length / 4) < 128;
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = pixels[i + 1] = pixels[i + 2] = invert ? 255 - pixels[i] : pixels[i];
  }
  context.putImageData(frame, 0, 0);
}

export async function openCardReader(): Promise<CardReader> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr",
    langPath: "/ocr",
    workerBlobURL: false,
    cacheMethod: "none",
    errorHandler: () => undefined,
  });
  const canvas = document.createElement("canvas");
  let pass = 0;

  return {
    async read(video) {
      drawFrame(video, canvas);
      await worker.setParameters({ tessedit_pageseg_mode: PASSES[pass++ % PASSES.length] });
      const { data } = await worker.recognize(canvas);
      return data.text;
    },
    close() {
      canvas.width = 0;
      canvas.height = 0;
      void worker.terminate();
    },
  };
}
