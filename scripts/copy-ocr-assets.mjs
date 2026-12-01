import { copyFileSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const modules = join(process.cwd(), "node_modules");
const target = join(process.cwd(), "public", "ocr");

const files = [
  ["tesseract.js/dist", "worker.min.js"],
  ["tesseract.js-core", "tesseract-core-lstm.wasm.js"],
  ["tesseract.js-core", "tesseract-core-simd-lstm.wasm.js"],
  ["tesseract.js-core", "tesseract-core-relaxedsimd-lstm.wasm.js"],
  ["@tesseract.js-data/eng/4.0.0_best_int", "eng.traineddata.gz"],
];

rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const [directory, file] of files) copyFileSync(join(modules, directory, file), join(target, file));
