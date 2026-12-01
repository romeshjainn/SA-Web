import * as ort from "onnxruntime-web/wasm";
import { boxesFromMap, decodeLine, detectionInput, lineInput, type Picture, type TextRead } from "@/lib/card-scan/text-lines";

export type ScanRequest = { type: "load"; base: string } | { type: "read"; id: number; picture: Picture };

export type ScanReply =
  | { type: "progress"; value: number }
  | { type: "ready" }
  | { type: "reads"; id: number; reads: TextRead[] }
  | { type: "error"; message: string };

type Models = { detect: ort.InferenceSession; read: ort.InferenceSession; alphabet: string[]; digitClasses: number[] };

const scope = self as unknown as {
  postMessage: (reply: ScanReply) => void;
  onmessage: ((event: MessageEvent<ScanRequest>) => void) | null;
};

const FILES = [
  { path: "ort-1.31.1.wasm", bytes: 14_848_852 },
  { path: "card-detect-v1.onnx", bytes: 1_780_590 },
  { path: "card-read-v1.onnx", bytes: 2_233_999 },
  { path: "alphabet-v1.json", bytes: 481 },
];
const TOTAL_BYTES = FILES.reduce((sum, file) => sum + file.bytes, 0);
const DETECT_SIDE = 544;

let models: Promise<Models> | null = null;

async function download(base: string) {
  let loaded = 0;
  let reported = 0;
  return Promise.all(
    FILES.map(async ({ path }) => {
      const response = await fetch(`${base}/ocr/${path}`);
      if (!response.ok || !response.body) throw new Error(`Couldn't load ${path}`);
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      const reader = response.body.getReader();
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        chunks.push(part.value);
        loaded += part.value.length;
        const value = Math.min(1, loaded / TOTAL_BYTES);
        if (value - reported >= 0.01) {
          reported = value;
          scope.postMessage({ type: "progress", value });
        }
      }
      return new Blob(chunks).arrayBuffer();
    }),
  );
}

async function load(base: string): Promise<Models> {
  const [wasm, detectModel, readModel, alphabetFile] = await download(base);
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = wasm;
  ort.env.logLevel = "error";
  const detect = await ort.InferenceSession.create(detectModel);
  const read = await ort.InferenceSession.create(readModel);
  const alphabet = JSON.parse(new TextDecoder().decode(alphabetFile)) as string[];
  const loadedModels = { detect, read, alphabet, digitClasses: [..."0123456789"].map((digit) => alphabet.indexOf(digit)) };
  await readPicture(loadedModels, { data: new Uint8ClampedArray(64 * 64 * 4), width: 64, height: 64 });
  return loadedModels;
}

async function readPicture({ detect, read, alphabet, digitClasses }: Models, picture: Picture) {
  const input = detectionInput(picture, DETECT_SIDE);
  const detected = await detect.run({ [detect.inputNames[0]]: new ort.Tensor("float32", input.data, [1, 3, input.height, input.width]) });
  const map = detected[detect.outputNames[0]];
  const reads: TextRead[] = [];
  for (const box of boxesFromMap(map.data as Float32Array, map.dims[3], map.dims[2], picture)) {
    const line = lineInput(picture, box);
    const result = await read.run({ [read.inputNames[0]]: new ort.Tensor("float32", line.data, [1, 3, line.height, line.width]) });
    const probs = result[read.outputNames[0]];
    reads.push(decodeLine(probs.data as Float32Array, probs.dims[1], probs.dims[2], alphabet, digitClasses, box));
  }
  return reads;
}

async function handle(request: ScanRequest) {
  try {
    if (request.type === "load") {
      models = load(request.base);
      await models;
      scope.postMessage({ type: "ready" });
      return;
    }
    if (!models) throw new Error("Scanner isn't loaded");
    scope.postMessage({ type: "reads", id: request.id, reads: await readPicture(await models, request.picture) });
  } catch (error) {
    scope.postMessage({ type: "error", message: error instanceof Error ? error.message : "Scanner failed" });
  }
}

scope.onmessage = (event) => void handle(event.data);
