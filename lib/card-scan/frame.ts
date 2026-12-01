import type { Picture } from "@/lib/card-scan/text-lines";

export type FrameHint = "dark" | "glare" | "blurry";

export const FRAME_WIDTH = 1080;
export const FRAME_HEIGHT = 681;

const CARD_RATIO = FRAME_WIDTH / FRAME_HEIGHT;

export function captureFrame(video: HTMLVideoElement, canvas: HTMLCanvasElement): Picture | null {
  const { videoWidth, videoHeight } = video;
  if (!videoWidth || !videoHeight) return null;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;
  const width = Math.min(videoWidth, videoHeight * CARD_RATIO);
  const height = width / CARD_RATIO;
  canvas.width = FRAME_WIDTH;
  canvas.height = FRAME_HEIGHT;
  context.drawImage(video, (videoWidth - width) / 2, (videoHeight - height) / 2, width, height, 0, 0, FRAME_WIDTH, FRAME_HEIGHT);
  return { data: context.getImageData(0, 0, FRAME_WIDTH, FRAME_HEIGHT).data, width: FRAME_WIDTH, height: FRAME_HEIGHT };
}

export function frameHint({ data, width, height }: Picture): FrameHint | null {
  let light = 0;
  let burnt = 0;
  let edges = 0;
  let count = 0;
  for (let y = 2; y < height; y += 4) {
    for (let x = 4; x < width; x += 4) {
      const at = (y * width + x) * 4;
      const value = data[at + 1];
      light += value;
      if (value > 250) burnt++;
      if (Math.abs(value - data[at - 7]) > 14) edges++;
      count++;
    }
  }
  if (light / count < 45) return "dark";
  if (burnt / count > 0.12) return "glare";
  if (edges / count < 0.004) return "blurry";
  return null;
}
