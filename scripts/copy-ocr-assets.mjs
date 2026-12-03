import { copyFileSync, cpSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const target = join(process.cwd(), "public", "ocr");

mkdirSync(target, { recursive: true });
copyFileSync(
  join(process.cwd(), "node_modules", "onnxruntime-web", "dist", "ort-wasm-simd-threaded.wasm"),
  join(target, "ort-1.31.1.wasm"),
);

cpSync(join(process.cwd(), "node_modules", "pdfjs-dist", "wasm"), join(process.cwd(), "public", "pdfjs", "wasm"), { recursive: true });
